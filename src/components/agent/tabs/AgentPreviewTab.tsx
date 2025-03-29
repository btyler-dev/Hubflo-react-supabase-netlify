
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Play, Send } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

type AgentPreviewTabProps = {
  agent: any;
  organization?: any;
  isPublic?: boolean;
};

const AgentPreviewTab = ({ agent, organization, isPublic = false }: AgentPreviewTabProps) => {
  const [message, setMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{type: 'user' | 'agent', content: string}>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Fetch existing conversation or create a new one when component mounts
  useEffect(() => {
    const initializeConversation = async () => {
      if ((!user && !isPublic) || !agent) return;
      
      try {
        // For public chats, try to load conversation ID from localStorage
        if (isPublic) {
          const storedConversationId = localStorage.getItem(`public_chat_${agent.public_id}`);
          if (storedConversationId) {
            setConversationId(storedConversationId);
            
            // Fetch messages for this conversation
            const { data: existingMessages, error: messagesError } = await supabase
              .from('messages')
              .select('*')
              .eq('conversation_id', storedConversationId)
              .order('created_at', { ascending: true });
              
            if (messagesError) throw messagesError;
            
            if (existingMessages && existingMessages.length > 0) {
              const formattedMessages = existingMessages.map(msg => ({
                type: msg.role === 'user' ? 'user' as const : 'agent' as const,
                content: msg.content
              }));
              
              setChatMessages(formattedMessages);
              
              // Get the openai_message_id from the last assistant message
              const lastAssistantMsg = [...existingMessages]
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                .find(msg => msg.role === 'assistant');
                
              if (lastAssistantMsg?.openai_message_id) {
                setPreviousResponseId(lastAssistantMsg.openai_message_id);
              }
            } else {
              // No messages found for this conversation, it might have been deleted
              localStorage.removeItem(`public_chat_${agent.public_id}`);
              setConversationId(null);
            }
          }
          
          // If no valid conversation found or no conversation ID in localStorage,
          // we'll create a new one when the user sends their first message
          if (!storedConversationId && agent.welcome_message) {
            const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
            setChatMessages([welcomeMessage]);
          }
          
          return;
        }
        
        // For authenticated users, try to find an existing conversation
        const { data: existingConversations, error: fetchError } = await supabase
          .from('conversations')
          .select('id, messages(id, content, role, created_at, openai_message_id)')
          .eq('user_id', user.id)
          .eq('agent_id', agent.id)
          .order('updated_at', { ascending: false })
          .limit(1);
        
        if (fetchError) throw fetchError;
        
        if (existingConversations && existingConversations.length > 0) {
          // Use existing conversation
          const conversation = existingConversations[0];
          setConversationId(conversation.id);
          
          // Load messages if available
          if (conversation.messages && conversation.messages.length > 0) {
            const formattedMessages = conversation.messages
              .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
              .map(msg => ({
                type: msg.role === 'user' ? 'user' as const : 'agent' as const,
                content: msg.content
              }));
            
            setChatMessages(formattedMessages);
            
            // Get the openai_message_id from the last assistant message
            const lastAssistantMsg = [...conversation.messages]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .find(msg => msg.role === 'assistant');
              
            if (lastAssistantMsg?.openai_message_id) {
              setPreviousResponseId(lastAssistantMsg.openai_message_id);
            }
          } else if (agent.welcome_message) {
            // If no messages but welcome message exists, add it
            const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
            setChatMessages([welcomeMessage]);
            
            // Save welcome message to database
            const { data: msgData, error: msgError } = await supabase.from('messages').insert({
              conversation_id: conversation.id,
              content: agent.welcome_message,
              role: 'assistant'
            }).select();
            
            if (msgError) throw msgError;
            
            if (msgData && msgData[0].openai_message_id) {
              setPreviousResponseId(msgData[0].openai_message_id);
            }
          }
        } else {
          // Create a new conversation
          const { data: newConversation, error: createError } = await supabase
            .from('conversations')
            .insert({
              agent_id: agent.id,
              user_id: user.id
            })
            .select()
            .single();
          
          if (createError) throw createError;
          
          setConversationId(newConversation.id);
          
          // Add welcome message if available
          if (agent.welcome_message) {
            const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
            setChatMessages([welcomeMessage]);
            
            // Save welcome message to database
            const { data: msgData, error: msgError } = await supabase.from('messages').insert({
              conversation_id: newConversation.id,
              content: agent.welcome_message,
              role: 'assistant'
            }).select();
            
            if (msgError) throw msgError;
            
            if (msgData && msgData[0].openai_message_id) {
              setPreviousResponseId(msgData[0].openai_message_id);
            }
          }
        }
      } catch (error: any) {
        console.error("Error initializing conversation:", error);
        toast({
          variant: "destructive",
          title: "Conversation Error",
          description: "Failed to initialize conversation. Please try again."
        });
      }
    };
    
    initializeConversation();
  }, [user, agent, isPublic]);
  
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isLoading) return;
    
    if (!conversationId) {
      // Create a new conversation
      try {
        if (isPublic) {
          // For public chats, create a conversation with user_id set to null
          const { data: newConversation, error } = await supabase
            .from('conversations')
            .insert({
              agent_id: agent.id,
              user_id: user?.id || null
            })
            .select()
            .single();
          
          if (error) throw error;
          setConversationId(newConversation.id);
          
          // Store conversation ID in localStorage for public chats
          if (isPublic) {
            localStorage.setItem(`public_chat_${agent.public_id}`, newConversation.id);
          }
        } else if (user) {
          // For authenticated users
          const { data: newConversation, error } = await supabase
            .from('conversations')
            .insert({
              agent_id: agent.id,
              user_id: user.id
            })
            .select()
            .single();
          
          if (error) throw error;
          setConversationId(newConversation.id);
        } else {
          // Should never happen as we check for isPublic || user above
          throw new Error("Cannot create conversation: No user ID and not a public chat");
        }
      } catch (error: any) {
        console.error("Error creating conversation:", error);
        toast({
          variant: "destructive",
          title: "Conversation Error",
          description: "Failed to create conversation. Please try again."
        });
        return;
      }
    }
    
    // Add user message to chat UI
    const userMessage = {type: 'user' as const, content: message};
    setChatMessages(prev => [...prev, userMessage]);
    setMessage("");
    setIsLoading(true);
    
    try {
      // Save user message to database
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        content: message,
        role: 'user'
      });
      
      // Update conversation timestamp
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);
      
      // Call the Supabase Edge Function to get a response from OpenAI
      const { data, error } = await supabase.functions.invoke('chat-with-agent', {
        body: {
          messages: [...chatMessages, userMessage],
          agent: agent,
          organization: organization,
          conversationId: conversationId,
          previousResponseId: previousResponseId,
          isPublic: isPublic
        }
      });
      
      if (error) throw error;
      
      // Add the agent's response to the chat UI
      const agentResponse = {
        type: 'agent' as const,
        content: data.response
      };
      
      setChatMessages(prev => [...prev, agentResponse]);
      
      // Save agent response to database
      const { data: msgData } = await supabase.from('messages').insert({
        conversation_id: conversationId,
        content: data.response,
        role: 'assistant',
        openai_message_id: data.responseId
      }).select();
      
      // Update the previous response ID for the next message
      if (data.responseId) {
        setPreviousResponseId(data.responseId);
      }
      
      // Log usage statistics for potential future analytics
      console.log("OpenAI API usage:", data.usage);
      
    } catch (error: any) {
      console.error("Error calling OpenAI:", error);
      toast({
        variant: "destructive",
        title: "Error getting response",
        description: error.message || "Failed to get a response from the AI service."
      });
      
      // Add a fallback error message from the agent
      setChatMessages(prev => [...prev, {
        type: 'agent',
        content: "I'm sorry, I encountered an error while processing your request. Please try again later."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset conversation function
  const handleResetConversation = async () => {
    if (isLoading) return;
    
    setChatMessages([]);
    setPreviousResponseId(null);
    
    if (isPublic) {
      // For public chats, clear localStorage and create a new conversation
      localStorage.removeItem(`public_chat_${agent.public_id}`);
      setConversationId(null);
      
      // Add welcome message if available
      if (agent.welcome_message) {
        const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
        setChatMessages([welcomeMessage]);
      }
    } else if (conversationId && user) {
      // For authenticated users, clear existing messages
      try {
        // Clear existing messages for this conversation
        await supabase
          .from('messages')
          .delete()
          .eq('conversation_id', conversationId);
        
        // Add welcome message if available
        if (agent.welcome_message) {
          const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
          setChatMessages([welcomeMessage]);
          
          // Save welcome message to database
          const { data } = await supabase.from('messages').insert({
            conversation_id: conversationId,
            content: agent.welcome_message,
            role: 'assistant'
          }).select();
          
          if (data && data[0].openai_message_id) {
            setPreviousResponseId(data[0].openai_message_id);
          }
        }
      } catch (error) {
        console.error("Error resetting conversation:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to reset conversation. Please try again."
        });
      }
    }
  };

  // Get initial letter for avatar fallback
  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  // Determine if we should show reset button
  const canResetConversation = chatMessages.length > (agent.welcome_message ? 1 : 0);

  // Render the chat interface
  const renderChatInterface = () => {
    return (
      <div className={`border rounded-lg p-4 mb-4 bg-muted/20 min-h-[300px] ${isPublic ? 'max-h-[600px]' : 'max-h-[500px]'} flex flex-col`}>
        <div className="flex-1 overflow-y-auto space-y-4 mb-4">
          {chatMessages.length === 0 ? (
            <div className="text-center text-muted-foreground pt-20">
              Start a conversation to see how this agent responds.
            </div>
          ) : (
            chatMessages.map((msg, index) => (
              <div key={index} className={`flex gap-2 items-start ${msg.type === 'user' ? 'justify-end' : ''}`}>
                {msg.type === 'agent' && (
                  <Avatar className="h-8 w-8 mt-1">
                    {agent.avatar_url ? (
                      <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
                    ) : (
                      <AvatarFallback>
                        {getInitials(agent.agent_name || agent.title)}
                      </AvatarFallback>
                    )}
                  </Avatar>
                )}
                <div className={`p-2 rounded-lg max-w-[80%] ${
                  msg.type === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-primary/10'
                }`}>
                  {msg.content}
                </div>
                {msg.type === 'user' && (
                  <Avatar className="h-8 w-8 mt-1">
                    <AvatarFallback>U</AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex gap-2 items-start">
              <Avatar className="h-8 w-8 mt-1">
                {agent.avatar_url ? (
                  <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
                ) : (
                  <AvatarFallback>
                    {getInitials(agent.agent_name || agent.title)}
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="bg-primary/10 p-2 rounded-lg">
                <div className="flex space-x-2">
                  <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          )}
        </div>
        
        <form onSubmit={handleSendMessage} className="mt-auto flex gap-2 pt-4">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
            disabled={isLoading}
          />
          <Button type="submit" size="icon" disabled={isLoading}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    );
  };

  // Public mode has a simpler UI
  if (isPublic) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center space-x-4 mb-6">
          <Avatar className="h-14 w-14">
            {agent.avatar_url ? (
              <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
            ) : (
              <AvatarFallback>
                {getInitials(agent.agent_name || agent.title)}
              </AvatarFallback>
            )}
          </Avatar>
          <div>
            <div className="font-semibold text-xl">{agent.agent_name || agent.title}</div>
            <div className="text-muted-foreground">{agent.description || "No description provided."}</div>
          </div>
        </div>
        
        {renderChatInterface()}
        
        {canResetConversation && (
          <div className="text-center">
            <Button 
              variant="outline" 
              onClick={handleResetConversation} 
              disabled={isLoading}
              className="mt-2"
            >
              <Play className="h-4 w-4 mr-2" />
              Start New Conversation
            </Button>
          </div>
        )}
        
        {organization && (
          <div className="mt-8 text-center text-sm text-muted-foreground">
            <p>Powered by {organization.name}</p>
            {organization.website && (
              <a 
                href={organization.website.startsWith('http') ? organization.website : `https://${organization.website}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="underline hover:text-primary"
              >
                {organization.website}
              </a>
            )}
          </div>
        )}
      </div>
    );
  }

  // Preview mode with organization details
  return (
    <div className="grid md:grid-cols-2 gap-8">
      <div>
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Agent Preview</CardTitle>
            <CardDescription>
              This is how your agent will appear to end users.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4 mb-4">
              <Avatar className="h-14 w-14">
                {agent.avatar_url ? (
                  <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
                ) : (
                  <AvatarFallback>
                    {getInitials(agent.agent_name || agent.title)}
                  </AvatarFallback>
                )}
              </Avatar>
              <div>
                <div className="font-semibold text-xl">{agent.agent_name || agent.title}</div>
                <div className="text-muted-foreground">{agent.description || "No description provided."}</div>
              </div>
            </div>
            
            {renderChatInterface()}
          </CardContent>
          <CardFooter>
            <Button 
              className="w-full" 
              onClick={handleResetConversation}
              disabled={isLoading || chatMessages.length === 0}
            >
              <Play className="h-4 w-4 mr-2" />
              Reset Conversation
            </Button>
          </CardFooter>
        </Card>
      </div>
      
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Public Information</CardTitle>
            <CardDescription>
              These details from your organization will be visible to users who interact with your agent.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-medium mb-1">Services Overview</h3>
              <p className="text-muted-foreground">
                {organization?.services_overview || "No services overview provided."}
              </p>
            </div>
            
            <div>
              <h3 className="font-medium mb-1">Business Details</h3>
              <p className="text-muted-foreground">
                {organization?.business_overview || "No business details provided."}
              </p>
            </div>
            
            {organization?.contact_info && (
              <div>
                <h3 className="font-medium mb-1">Contact Information</h3>
                <div className="text-muted-foreground">
                  {organization.contact_info.email && <p>Email: {organization.contact_info.email}</p>}
                  {organization.contact_info.phone && <p>Phone: {organization.contact_info.phone}</p>}
                  {organization.website && <p>Website: {organization.website}</p>}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AgentPreviewTab;
