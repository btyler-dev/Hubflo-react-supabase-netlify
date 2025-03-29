import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Play, Send, Lightning } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";

type AgentPreviewTabProps = {
  agent: any;
  organization?: any;
  isPublic?: boolean;
  onError?: (message: string) => void;
};

const AgentPreviewTab = ({ agent, organization, isPublic = false, onError }: AgentPreviewTabProps) => {
  const [message, setMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{type: 'user' | 'agent', content: string}>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  
  useEffect(() => {
    const initializeConversation = async () => {
      if ((!user && !isPublic) || !agent) return;
      
      try {
        if (isPublic) {
          const storedConversationId = localStorage.getItem(`public_chat_${agent.public_id}`);
          if (storedConversationId) {
            setConversationId(storedConversationId);
            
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
              
              const lastAssistantMsg = [...existingMessages]
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                .find(msg => msg.role === 'assistant');
                
              if (lastAssistantMsg?.openai_message_id) {
                setPreviousResponseId(lastAssistantMsg.openai_message_id);
              }
            } else {
              localStorage.removeItem(`public_chat_${agent.public_id}`);
              setConversationId(null);
            }
          }
          
          if (!storedConversationId && agent.welcome_message) {
            const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
            setChatMessages([welcomeMessage]);
          }
          
          return;
        }
        
        const { data: existingConversations, error: fetchError } = await supabase
          .from('conversations')
          .select('id, messages(id, content, role, created_at, openai_message_id)')
          .eq('user_id', user.id)
          .eq('agent_id', agent.id)
          .order('updated_at', { ascending: false })
          .limit(1);
        
        if (fetchError) throw fetchError;
        
        if (existingConversations && existingConversations.length > 0) {
          const conversation = existingConversations[0];
          setConversationId(conversation.id);
          
          if (conversation.messages && conversation.messages.length > 0) {
            const formattedMessages = conversation.messages
              .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
              .map(msg => ({
                type: msg.role === 'user' ? 'user' as const : 'agent' as const,
                content: msg.content
              }));
            
            setChatMessages(formattedMessages);
            
            const lastAssistantMsg = [...conversation.messages]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .find(msg => msg.role === 'assistant');
              
            if (lastAssistantMsg?.openai_message_id) {
              setPreviousResponseId(lastAssistantMsg.openai_message_id);
            }
          } else if (agent.welcome_message) {
            const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
            setChatMessages([welcomeMessage]);
            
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
          
          if (agent.welcome_message) {
            const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
            setChatMessages([welcomeMessage]);
            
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
        if (onError) {
          onError("Failed to initialize conversation. Please try again.");
        } else {
          toast({
            variant: "destructive",
            title: "Conversation Error",
            description: "Failed to initialize conversation. Please try again."
          });
        }
      }
    };
    
    initializeConversation();
  }, [user, agent, isPublic]);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isLoading]);
  
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isLoading) return;
    
    if (!conversationId) {
      try {
        if (isPublic) {
          console.log("Creating public conversation for agent:", agent.id);
          const { data: newConversation, error } = await supabase
            .from('conversations')
            .insert({
              agent_id: agent.id,
              user_id: null
            })
            .select()
            .single();
          
          if (error) {
            console.error("Error creating public conversation:", error);
            throw new Error(error.message || "Failed to create conversation");
          }
          
          console.log("Created public conversation:", newConversation);
          setConversationId(newConversation.id);
          
          localStorage.setItem(`public_chat_${agent.public_id}`, newConversation.id);
        } else if (user) {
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
          throw new Error("Cannot create conversation: No user ID and not a public chat");
        }
      } catch (error: any) {
        console.error("Error creating conversation:", error);
        if (onError) {
          onError(error.message || "Failed to create conversation. Please try again.");
        } else {
          toast({
            variant: "destructive",
            title: "Conversation Error",
            description: "Failed to create conversation. Please try again."
          });
        }
        return;
      }
    }
    
    const userMessage = {type: 'user' as const, content: message};
    setChatMessages(prev => [...prev, userMessage]);
    setMessage("");
    setIsLoading(true);
    
    try {
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        content: message,
        role: 'user'
      });
      
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);
      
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
      
      const agentResponse = {
        type: 'agent' as const,
        content: data.response
      };
      
      setChatMessages(prev => [...prev, agentResponse]);
      
      const { data: msgData } = await supabase.from('messages').insert({
        conversation_id: conversationId,
        content: data.response,
        role: 'assistant',
        openai_message_id: data.responseId
      }).select();
      
      if (data.responseId) {
        setPreviousResponseId(data.responseId);
      }
      
      console.log("OpenAI API usage:", data.usage);
    } catch (error: any) {
      console.error("Error calling OpenAI:", error);
      if (onError) {
        onError(error.message || "Failed to get a response from the AI service.");
      } else {
        toast({
          variant: "destructive",
          title: "Error getting response",
          description: error.message || "Failed to get a response from the AI service."
        });
      }
      
      setChatMessages(prev => [...prev, {
        type: 'agent',
        content: "I'm sorry, I encountered an error while processing your request. Please try again later."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetConversation = async () => {
    if (isLoading) return;
    
    setChatMessages([]);
    setPreviousResponseId(null);
    
    if (isPublic) {
      localStorage.removeItem(`public_chat_${agent.public_id}`);
      setConversationId(null);
      
      if (agent.welcome_message) {
        const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
        setChatMessages([welcomeMessage]);
      }
    } else if (conversationId && user) {
      try {
        await supabase
          .from('messages')
          .delete()
          .eq('conversation_id', conversationId);
        
        if (agent.welcome_message) {
          const welcomeMessage = {type: 'agent' as const, content: agent.welcome_message};
          setChatMessages([welcomeMessage]);
          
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

  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  const canResetConversation = chatMessages.length > (agent.welcome_message ? 1 : 0);

  const renderChatInterface = () => {
    return (
      <div className={`flex flex-col ${isPublic ? 'h-full' : 'min-h-[300px] max-h-[500px]'}`}>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {chatMessages.length === 0 ? (
            <div className="text-center text-muted-foreground py-20">
              Start a conversation to see how this agent responds.
            </div>
          ) : (
            chatMessages.map((msg, index) => (
              <div 
                key={index} 
                className={`flex gap-2 items-start max-w-[85%] ${msg.type === 'user' ? 'ml-auto' : 'mr-auto'}`}
              >
                {msg.type === 'agent' && (
                  <div className="flex-shrink-0 mt-1">
                    {msg.type === 'agent' && (
                      <Avatar className="h-8 w-8">
                        {agent.avatar_url ? (
                          <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
                        ) : (
                          <AvatarFallback className="bg-primary text-primary-foreground">
                            {getInitials(agent.agent_name || agent.title)}
                          </AvatarFallback>
                        )}
                      </Avatar>
                    )}
                  </div>
                )}
                <div 
                  className={`p-3 rounded-2xl ${
                    msg.type === 'user' 
                      ? 'bg-primary text-primary-foreground rounded-tr-none' 
                      : 'bg-muted rounded-tl-none'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.type === 'user' && (
                  <div className="invisible w-8 flex-shrink-0"></div>
                )}
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex gap-2 items-start max-w-[85%]">
              <div className="flex-shrink-0 mt-1">
                <Avatar className="h-8 w-8">
                  {agent.avatar_url ? (
                    <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
                  ) : (
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {getInitials(agent.agent_name || agent.title)}
                    </AvatarFallback>
                  )}
                </Avatar>
              </div>
              <div className="bg-muted p-3 rounded-2xl rounded-tl-none">
                <div className="flex space-x-2">
                  <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        
        <form 
          onSubmit={handleSendMessage} 
          className={`flex gap-2 p-4 ${isPublic ? 'border-t' : ''}`}
        >
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 rounded-full"
            disabled={isLoading}
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={isLoading}
            className="rounded-full h-10 w-10 flex-shrink-0 bg-primary"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    );
  };

  if (isPublic) {
    return (
      <div className="h-full flex flex-col">
        {canResetConversation && !isMobile && (
          <div className="text-center py-2 border-b">
            <Button 
              variant="ghost" 
              onClick={handleResetConversation} 
              disabled={isLoading}
              size="sm"
              className="text-xs"
            >
              <Play className="h-3 w-3 mr-1" />
              Start New Conversation
            </Button>
          </div>
        )}
        
        {renderChatInterface()}
        
        {canResetConversation && isMobile && (
          <div className="text-center p-2 border-t">
            <Button 
              variant="outline" 
              onClick={handleResetConversation} 
              disabled={isLoading}
              size="sm"
              className="rounded-full text-xs"
            >
              <Play className="h-3 w-3 mr-1" />
              Start New Conversation
            </Button>
          </div>
        )}
      </div>
    );
  }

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
