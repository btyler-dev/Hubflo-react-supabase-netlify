import { useState, useEffect, useRef } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import InboxEmptyState from "./InboxEmptyState";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Conversation } from "@/pages/Inbox";
import { Spinner } from "@/components/ui/spinner";
import ReactMarkdown from 'react-markdown';
import { Badge } from "@/components/ui/badge";
import { AUTO_CLOSE_TIMEOUT_MINUTES } from "@/components/agent/chat/types";

// Message type
type Message = {
  id: string;
  content: string;
  sender: "user" | "agent" | "system";
  timestamp: string;
};

interface ConversationDetailsProps {
  conversation?: Conversation | null;
}

const ConversationDetails = ({ conversation }: ConversationDetailsProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch messages when conversation changes
  useEffect(() => {
    const fetchMessages = async () => {
      if (!conversation) return;
      
      try {
        setIsLoading(true);
        
        console.log("Fetching messages for conversation:", conversation.id);
        
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversation.id)
          .order('created_at', { ascending: true });
          
        if (error) throw error;
        
        console.log("Retrieved messages:", data?.length || 0);
        
        if (data) {
          // Transform the messages to our format
          const formattedMessages: Message[] = data.map(msg => ({
            id: msg.id,
            content: msg.content,
            sender: msg.role === 'user' ? 'user' : msg.role === 'assistant' ? 'agent' : 'system',
            timestamp: msg.created_at
          }));
          
          setMessages(formattedMessages);
        }
      } catch (error: any) {
        console.error("Error fetching messages:", error);
        toast({
          variant: "destructive",
          title: "Failed to load messages",
          description: error.message || "An unexpected error occurred"
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (conversation) {
      fetchMessages();
    } else {
      setMessages([]);
    }
  }, [conversation, toast]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Subscribe to message changes
  useEffect(() => {
    if (!conversation?.id) return;
    
    // Set up a subscription for new messages
    const channel = supabase
      .channel(`conversation-${conversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`
        },
        (payload) => {
          console.log('New message received:', payload);
          const newMessage = payload.new;
          
          // Add the new message to our state if it's not already there
          setMessages(prev => {
            // Check if message already exists in our list
            if (prev.some(msg => msg.id === newMessage.id)) return prev;
            
            // Add the new message
            return [...prev, {
              id: newMessage.id,
              content: newMessage.content,
              sender: newMessage.role === 'user' ? 'user' : newMessage.role === 'assistant' ? 'agent' : 'system',
              timestamp: newMessage.created_at
            }];
          });
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversation?.id]);

  const handleSendMessage = async () => {
    if (newMessage.trim() && conversation && user && conversation.state === 'open') {
      // Add user message to UI first for immediate feedback
      const userMessage: Message = {
        id: Date.now().toString(),
        content: newMessage,
        sender: "user",
        timestamp: new Date().toISOString(),
      };
      
      setMessages((prev) => [...prev, userMessage]);
      const messageContent = newMessage;
      setNewMessage("");
      setIsSending(true);
      
      try {
        console.log("Sending message to conversation:", conversation.id);
        
        // Insert the message into the database
        const { data: insertedMessage, error: insertError } = await supabase
          .from('messages')
          .insert({
            conversation_id: conversation.id,
            content: messageContent,
            role: 'user'
          })
          .select()
          .single();
          
        if (insertError) throw insertError;
        
        // Update the conversation's updated_at timestamp
        const { error: updateError } = await supabase
          .from('conversations')
          .update({ updated_at: new Date().toISOString() })
          .eq('id', conversation.id);
          
        if (updateError) throw updateError;
        
        // In a real app, this is where you'd trigger the agent to respond
        // For now, we'll simulate a response
        setTimeout(async () => {
          const agentResponse = "Thank you for your message. I'll look into this for you right away.";
          
          // Add agent response to UI
          const agentMessage: Message = {
            id: (Date.now() + 1).toString(),
            content: agentResponse,
            sender: "agent",
            timestamp: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, agentMessage]);
          
          // Insert the agent's response into the database
          const { error: responseError } = await supabase
            .from('messages')
            .insert({
              conversation_id: conversation.id,
              content: agentResponse,
              role: 'assistant'
            });
            
          if (responseError) {
            console.error("Error saving agent response:", responseError);
          }
            
          // Update the conversation's updated_at timestamp again
          await supabase
            .from('conversations')
            .update({ updated_at: new Date().toISOString() })
            .eq('id', conversation.id);
            
          setIsSending(false);
        }, 1000);
        
      } catch (error: any) {
        console.error("Error sending message:", error);
        toast({
          variant: "destructive",
          title: "Failed to send message",
          description: error.message || "An unexpected error occurred"
        });
        setIsSending(false);
      }
    }
  };

  // Helper function to render message by sender type
  const renderMessage = (message: Message) => {
    if (message.sender === 'system') {
      return (
        <div key={message.id} className="flex justify-center my-4">
          <div className="bg-muted/50 text-muted-foreground rounded-md px-3 py-1 text-xs">
            {message.content}
          </div>
        </div>
      );
    }
    
    return (
      <div 
        key={message.id}
        className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
      >
        <div 
          className={`rounded-lg px-4 py-2 max-w-[80%] ${
            message.sender === "user" 
              ? "bg-muted text-foreground" 
              : "bg-transparent border border-border text-foreground"
          }`}
        >
          {message.sender === "agent" ? (
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown components={{
                p: ({node, ...props}) => <p className="mb-2 last:mb-0 text-foreground" {...props}/>,
                ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-2 space-y-1 text-foreground" {...props}/>,
                ol: ({node, ...props}) => <ol className="list-decimal pl-5 mb-2 space-y-1 text-foreground" {...props}/>,
                li: ({node, ...props}) => <li className="mb-1 text-foreground" {...props}/>,
                h1: ({node, ...props}) => <h1 className="text-lg font-bold mb-2 text-foreground" {...props}/>,
                h2: ({node, ...props}) => <h2 className="text-md font-bold mb-2 text-foreground" {...props}/>,
                h3: ({node, ...props}) => <h3 className="text-sm font-bold mb-2 text-foreground" {...props}/>,
                blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-gray-300 pl-2 italic my-2 text-foreground" {...props}/>
              }}>
                {message.content}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="break-words text-foreground">{message.content}</p>
          )}
          <p className="text-xs opacity-70 mt-1">
            {new Date(message.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </div>
    );
  };

  if (!conversation) {
    return <InboxEmptyState />;
  }

  // Check if there's an auto-close system message
  const hasAutoCloseMessage = messages.some(
    msg => msg.sender === 'system' && msg.content.includes('automatically closed due to')
  );

  return (
    <div className="flex flex-col h-full">
      {/* Conversation header */}
      <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-background z-10">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <div className="bg-primary text-primary-foreground rounded-full h-full w-full flex items-center justify-center font-semibold text-sm">
              {conversation.user_name.substring(0, 1).toUpperCase()}
            </div>
          </Avatar>
          <div>
            <h3 className="font-semibold text-foreground">{conversation.user_name}</h3>
            <div className="flex items-center gap-2">
              <p className="text-xs text-muted-foreground">
                {conversation.user_email} •
              </p>
              <p className="text-xs text-muted-foreground">
                Last active: {new Date(conversation.last_message_at).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        <div>
          <Badge variant={conversation.state === 'completed' ? 'secondary' : 'default'}>
            {conversation.state === 'completed' ? 'Completed' : 'Open'}
          </Badge>
        </div>
      </div>

      {/* Messages area */}
      <ScrollArea className="flex-1 px-4 py-4">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <Spinner size="sm" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center text-muted-foreground p-4">
            No messages yet. Start the conversation!
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map(renderMessage)}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      {/* Message input */}
      <div className="p-4 border-t mt-auto">
        <div className="flex gap-2">
          <Textarea
            placeholder={conversation.state === 'completed' 
              ? "This conversation has been completed" 
              : "Type your message..."
            }
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className="min-h-[60px] resize-none"
            disabled={isSending || conversation.state === 'completed'}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
          />
          <Button 
            onClick={handleSendMessage} 
            className="self-end"
            disabled={isSending || !newMessage.trim() || conversation.state === 'completed'}
          >
            {isSending ? <Spinner size="sm" className="mr-2" /> : <SendHorizontal className="h-5 w-5" />}
          </Button>
        </div>
        {conversation.state === 'completed' && (
          <p className="text-xs text-muted-foreground mt-2 text-center">
            {hasAutoCloseMessage 
              ? `This conversation was automatically closed after ${AUTO_CLOSE_TIMEOUT_MINUTES} minutes of inactivity.`
              : "This conversation has been marked as completed and cannot be responded to."
            }
          </p>
        )}
      </div>
    </div>
  );
};

export default ConversationDetails;
