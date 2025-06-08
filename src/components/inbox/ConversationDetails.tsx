import { useState, useEffect, useRef } from "react";
import { SendHorizontal, ChevronDown, ChevronUp, Clipboard, Check, X } from "lucide-react";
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import { Tables } from "@/types/database.types";
import { inboxService } from "@/services/inboxService";
import { removeSourcesFooter } from "@/utils/messageFilters";

// Message type
type Message = {
  id: string;
  content: string;
  sender: "user" | "agent" | "system";
  timestamp: string;
};

// Field value type
type FieldValue = {
  id: string;
  field_id: string;
  conversation_id: string;
  value: string;
  created_at: string;
  field?: {
    title: string;
    instructions?: string;
    field_type?: string;
  };
};

// Discovered value type
type DiscoveredValue = Tables<"conversation_discovered_values">;

interface ConversationDetailsProps {
  conversation?: Conversation | null;
}

const ConversationDetails = ({ conversation }: ConversationDetailsProps) => {
  const { user, isAdmin, isAdminLoading } = useAuth();
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [fieldValues, setFieldValues] = useState<FieldValue[]>([]);
  const [discoveredValues, setDiscoveredValues] = useState<DiscoveredValue[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingFields, setIsLoadingFields] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isClosingConversation, setIsClosingConversation] = useState(false);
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
          // Log the raw message data to see what we're working with
          console.log("Raw message data:", data);

          const formattedMessages: Message[] = data.map(msg => {
            const sender = msg.sender_type === 'user' ? 'user' : msg.sender_type === 'ai' ? 'agent' : 'system';
            console.log(`Message ${msg.id}: sender_type=${msg.sender_type}, mapped to sender=${sender}`);

            return {
              id: msg.id,
              content: msg.content,
              sender: sender,
              timestamp: msg.created_at
            };
          });

          console.log("Formatted messages with sender types:", formattedMessages);
          setMessages(formattedMessages);
        }
      } catch (error: unknown) {
        console.error("Error fetching messages:", error);
        toast({
          variant: "destructive",
          title: "Failed to load messages",
          description: error instanceof Error ? error.message : "An unexpected error occurred"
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

  // Fetch field values and discovered values
  useEffect(() => {
    const fetchFieldValues = async () => {
      if (!conversation) return;

      try {
        setIsLoadingFields(true);

        // Fetch form field values with field details
        const { data: fieldData, error: fieldError } = await supabase
          .from('conversation_field_values')
          .select(`
            *,
            field:field_id (
              title,
              instructions,
              field_type
            )
          `)
          .eq('conversation_id', conversation.id);

        if (fieldError) throw fieldError;

        // Fetch discovered values
        // Use type assertion to specify the table name
        // @ts-ignore - The table exists but TypeScript doesn't recognize it yet
        const { data: discoveredData, error: discoveredError } = await supabase
          .from('conversation_discovered_values')
          .select('*')
          .eq('conversation_id', conversation.id)
          .order('created_at', { ascending: true });

        if (discoveredError) throw discoveredError;

        // Use type assertions to help TypeScript understand the structure
        setFieldValues(fieldData as FieldValue[] || []);
        setDiscoveredValues(discoveredData as DiscoveredValue[] || []);
      } catch (error: unknown) {
        console.error("Error fetching field values:", error);
        toast({
          variant: "destructive", 
          title: "Failed to load conversation data",
          description: error instanceof Error ? error.message : "An unexpected error occurred"
        });
      } finally {
        setIsLoadingFields(false);
      }
    };

    if (conversation) {
      fetchFieldValues();
    } else {
      setFieldValues([]);
      setDiscoveredValues([]);
    }
  }, [conversation, toast]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Subscribe to message changes
  useEffect(() => {
    if (!conversation?.id) return;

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

          setMessages(prev => {
            if (prev.some(msg => msg.id === newMessage.id)) return prev;

            return [...prev, {
              id: newMessage.id,
              content: newMessage.content,
              sender: newMessage.sender_type === 'user' ? 'user' : newMessage.sender_type === 'ai' ? 'agent' : 'system',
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

        const { error: updateError } = await supabase
          .from('conversations')
          .update({ updated_at: new Date().toISOString() })
          .eq('id', conversation.id);

        if (updateError) throw updateError;

        setTimeout(async () => {
          const agentResponse = "Thank you for your message. I'll look into this for you right away.";

          const agentMessage: Message = {
            id: (Date.now() + 1).toString(),
            content: agentResponse,
            sender: "agent",
            timestamp: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, agentMessage]);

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

          await supabase
            .from('conversations')
            .update({ updated_at: new Date().toISOString() })
            .eq('id', conversation.id);

          setIsSending(false);
        }, 1000);

      } catch (error: unknown) {
        console.error("Error sending message:", error);
        toast({
          variant: "destructive",
          title: "Failed to send message",
          description: error instanceof Error ? error.message : "An unexpected error occurred"
        });
        setIsSending(false);
      }
    }
  };

  const renderMessage = (message: Message, index: number) => {
    // Log each message as it's rendered
    console.log(`Rendering message ${index}:`, {
      id: message.id,
      sender: message.sender,
      isUser: message.sender === 'user',
      isAgent: message.sender === 'agent',
      content: message.content.substring(0, 30) + (message.content.length > 30 ? '...' : '')
    });

    // Determine if this message is consecutive (same sender as previous)
    const isConsecutive = index > 0 && messages[index - 1].sender === message.sender;

    if (message.sender === 'system') {
      return (
        <div key={message.id} className="flex justify-center my-4">
          <div className="bg-muted/50 text-muted-foreground rounded-md px-3 py-1 text-xs">
            {message.content}
          </div>
        </div>
      );
    }

    // Filter out source references for agent messages
    const displayContent = message.sender === "agent" 
      ? removeSourcesFooter(message.content) 
      : message.content;

    return (
      <div
        key={message.id}
        className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
      >
        <div
          className={`rounded-lg px-4 py-2 max-w-[80%] ${message.sender === "user"
            ? "bg-[#8aa3d9] text-white"
            : "bg-[#f2f2f2] border-none text-foreground"
            }`}
        >
          {!isConsecutive && (
            <div className="text-xs font-medium mb-1">
              {message.sender === 'user' ? 'Human' : 'AI'}
            </div>
          )}

          {message.sender === "agent" ? (
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown components={{
                a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
                p: ({ node, ...props }) => <p className="mb-2 last:mb-0 text-[#060520]" {...props} />,
                ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-2 space-y-1 text-[#060520]" {...props} />,
                ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-2 space-y-1 text-[#060520]" {...props} />,
                li: ({ node, ...props }) => <li className="mb-1 text-[#060520]" {...props} />,
                h1: ({ node, ...props }) => <h1 className="text-lg font-bold mb-2 text-[#060520]" {...props} />,
                h2: ({ node, ...props }) => <h2 className="text-md font-bold mb-2 text-[#060520]" {...props} />,
                h3: ({ node, ...props }) => <h3 className="text-sm font-bold mb-2 text-[#060520]" {...props} />,
                blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-gray-300 pl-2 italic my-2 text-[#060520]" {...props} />
              }}>
                {displayContent}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="break-words text-white">{displayContent}</p>
          )}
          <p className="text-xs opacity-70 mt-1">
            {new Date(message.timestamp).toLocaleTimeString()} - {message.sender === 'user' ? 'Human' : 'AI'}
          </p>
        </div>
      </div>
    );
  };

  // Group field values by field type
  const inConversationFields = fieldValues.filter(fv => fv.field?.field_type === 'in_conversation' || !fv.field?.field_type);
  const postConversationFields = fieldValues.filter(fv => fv.field?.field_type === 'post_conversation');

  // Format data for clipboard copy
  const formatFieldData = () => {
    let text = `Conversation with ${conversation?.user_name} (${conversation?.user_email})\n`;
    text += `Date: ${new Date(conversation?.created_at || '').toLocaleString()}\n\n`;
    
    if (inConversationFields.length > 0) {
      text += "Form Fields:\n";
      inConversationFields.forEach(field => {
        text += `${field.field?.title || 'Unknown Field'}: ${field.value}\n`;
      });
      text += "\n";
    }
    
    if (postConversationFields.length > 0) {
      text += "Extracted Fields:\n";
      postConversationFields.forEach(field => {
        text += `${field.field?.title || 'Unknown Field'}: ${field.value}\n`;
      });
      text += "\n";
    }
    
    if (discoveredValues.length > 0) {
      text += "Discovered Information:\n";
      discoveredValues.forEach(item => {
        text += `${item.key_name}: ${item.value}\n`;
      });
    }
    
    return text;
  };

  // Copy field data to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(formatFieldData())
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(err => {
        console.error('Failed to copy: ', err);
        toast({
          variant: "destructive",
          title: "Failed to copy",
          description: "Could not copy information to clipboard"
        });
      });
  };

  // Handle manual conversation closure (for testing)
  const handleCloseConversation = async () => {
    if (!conversation) return;

    setIsClosingConversation(true);
    try {
      const { data, error } = await inboxService.closeConversationManually(conversation.id);
      
      if (error) {
        throw error;
      }

      toast({
        title: "Conversation closed",
        description: "Conversation has been closed and form extraction has been triggered.",
      });

      // The conversation state should update through the subscription
    } catch (error) {
      console.error("Failed to close conversation:", error);
      toast({
        variant: "destructive",
        title: "Failed to close conversation",
        description: error instanceof Error ? error.message : "An unexpected error occurred"
      });
    } finally {
      setIsClosingConversation(false);
    }
  };

  if (!conversation) {
    return <InboxEmptyState />;
  }

  const hasAutoCloseMessage = messages.some(
    msg => msg.sender === 'system' && msg.content.includes('automatically closed due to')
  );

  return (
    <div className="flex flex-col h-full">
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
        <div className="flex items-center gap-2">
          {conversation.state === 'completed' && (
            <Badge variant="secondary">Completed</Badge>
          )}
          {conversation.state === 'open' && (
            <div className="flex items-center gap-2 bg-yellow-100 p-1 rounded">
              <Badge variant="default">Open</Badge>
              {/* Close Conversation Icon Button - available to all users */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCloseConversation}
                disabled={isClosingConversation}
                className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-700 bg-red-50 border border-red-300"
                title="Close conversation and extract data"
              >
                {isClosingConversation ? (
                  <Spinner size="sm" />
                ) : (
                  <X className="h-5 w-5 text-red-600" />
                )}
              </Button>
              <span className="text-xs text-gray-600">← Click X to close</span>
            </div>
          )}
          
          {/* Debug info to see conversation state */}
          <div className="text-xs bg-blue-100 px-2 py-1 rounded">
            State: {conversation.state}
          </div>
        </div>
      </div>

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
            {messages.map((message, index) => renderMessage(message, index))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      {/* Conversation Information Panel */}
      {conversation.state === 'completed' && (
        <div className="border-t bg-gray-50">
          <Accordion type="single" collapsible defaultValue="info">
            <AccordionItem value="info" className="border-none">
              <AccordionTrigger className="px-4 py-2 text-sm font-medium hover:no-underline">
                <div className="flex items-center">
                  Conversation Information
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-2 h-6 w-6"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyToClipboard();
                    }}
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Clipboard className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-3">
                {isLoadingFields ? (
                  <div className="flex justify-center items-center py-4">
                    <Spinner size="sm" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Form Fields Section */}
                    {inConversationFields.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">Form Fields</h4>
                        <div className="space-y-2">
                          {inConversationFields.map((field) => (
                            <div key={field.id} className="grid grid-cols-3 text-sm border-b pb-1">
                              <div className="font-medium">{field.field?.title || 'Unknown Field'}</div>
                              <div className="col-span-2">{field.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Extracted Fields Section */}
                    {postConversationFields.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">Extracted Fields</h4>
                        <div className="space-y-2">
                          {postConversationFields.map((field) => (
                            <div key={field.id} className="grid grid-cols-3 text-sm border-b pb-1">
                              <div className="font-medium">{field.field?.title || 'Unknown Field'}</div>
                              <div className="col-span-2">{field.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Discovered Values Section */}
                    {discoveredValues.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">Discovered Information</h4>
                        <div className="space-y-2">
                          {discoveredValues.map((item) => (
                            <div key={item.id} className="grid grid-cols-3 text-sm border-b pb-1">
                              <div className="font-medium capitalize">{item.key_name.replace(/_/g, ' ')}</div>
                              <div className="col-span-2">{item.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Show message if no data is available */}
                    {inConversationFields.length === 0 && 
                     postConversationFields.length === 0 && 
                     discoveredValues.length === 0 && (
                      <div className="text-center text-muted-foreground py-2">
                        No conversation data collected
                      </div>
                    )}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      )}

      <div className="p-4 border-t mt-auto">
        <div className="flex gap-2">
          <Textarea
            placeholder="Message sending is currently disabled"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className="min-h-[60px] resize-none"
            disabled={true}
          />
          <Button
            onClick={handleSendMessage}
            className="self-end"
            disabled={true}
          >
            <SendHorizontal className="h-5 w-5" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Message sending is currently disabled for internal users
        </p>
      </div>
    </div>
  );
};

export default ConversationDetails;
