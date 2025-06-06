import { useState, useEffect, useRef } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SendHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Conversation } from "@/pages/Inbox-new";
import ReactMarkdown from 'react-markdown';
import { format } from "date-fns";
import { inboxService } from "@/services/inboxService";

// Define different colors for message types
const colors = {
    agentBubble: "bg-blue-50 border-blue-200",
    agentText: "text-blue-800",
    agentLabel: "text-blue-500",
    agentIcon: "bg-blue-100 text-blue-600",
    userBubble: "bg-indigo-600",
    userText: "text-white",
    userLabel: "text-indigo-300",
    userIcon: "bg-indigo-700 text-white",
    systemBubble: "bg-muted/50",
    systemText: "text-muted-foreground",
};

// Message type with clear sender identification
interface Message {
    id: string;
    content: string;
    sender: "user" | "agent" | "system";
    timestamp: string;
}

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
    const [isClosingConversation, setIsClosingConversation] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Debug helper function
    const logMessageInfo = (prefix: string, msg: any) => {
        console.log(`${prefix}: id=${msg.id}, sender=${msg.sender || msg.role}, content="${msg.content.substring(0, 30)}${msg.content.length > 30 ? '...' : ''}"`);
    };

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
                    console.log("Raw message data sample:", data.slice(0, 2));

                    // Map database roles to sender types with clear logging
                    const formattedMessages: Message[] = data.map(msg => {
                        // Determine sender type from message sender_type
                        const sender = msg.sender_type === 'user' ? 'user' :
                            msg.sender_type === 'ai' ? 'agent' : 'system';

                        logMessageInfo("Message mapping", {
                            ...msg,
                            sender,
                            originalSenderType: msg.sender_type
                        });

                        return {
                            id: msg.id,
                            content: msg.content,
                            sender: sender,
                            timestamp: msg.created_at
                        };
                    });

                    console.log(`Formatted ${formattedMessages.length} messages with proper sender types`);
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

    // Scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Subscribe to message changes for real-time updates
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

                    // Map the role to sender type
                    const sender = newMessage.sender_type === 'user' ? 'user' :
                        newMessage.sender_type === 'ai' ? 'agent' : 'system';

                    logMessageInfo("Real-time message", {
                        ...newMessage,
                        sender,
                        originalSenderType: newMessage.sender_type
                    });

                    setMessages(prev => {
                        if (prev.some(msg => msg.id === newMessage.id)) return prev;

                        return [...prev, {
                            id: newMessage.id,
                            content: newMessage.content,
                            sender: sender,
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

    // Handle sending a new message
    const handleSendMessage = async () => {
        if (newMessage.trim() && conversation && user && conversation.state === 'open') {
            console.log("Sending message as user to conversation:", conversation.id);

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
                // Insert the message
                const { data: insertedMessage, error: insertError } = await supabase
                    .from('messages')
                    .insert({
                        conversation_id: conversation.id,
                        content: messageContent,
                        sender_type: 'user'
                    })
                    .select()
                    .single();

                if (insertError) throw insertError;

                // Update conversation timestamp
                const { error: updateError } = await supabase
                    .from('conversations')
                    .update({ updated_at: new Date().toISOString() })
                    .eq('id', conversation.id);

                if (updateError) throw updateError;

                // Simulate agent response
                setTimeout(async () => {
                    const agentResponse = "Thank you for your message. I'll look into this for you right away.";

                    console.log("Sending response as agent");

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
                            sender_type: 'ai'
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

    // Handle manual conversation closure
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

    // Render message with clear sender identification
    const renderMessage = (message: Message, index: number) => {
        // Log the message being rendered
        logMessageInfo(`Rendering message ${index}`, message);

        // Determine if this message is consecutive (same sender as previous)
        const isConsecutive = index > 0 && messages[index - 1].sender === message.sender;

        // Special rendering for system messages
        if (message.sender === 'system') {
            return (
                <div key={message.id} className="flex justify-center my-4">
                    <div className={`${colors.systemBubble} ${colors.systemText} rounded-md px-3 py-1 text-xs`}>
                        {message.content}
                    </div>
                </div>
            );
        }

        const isAgent = message.sender === 'agent';

        return (
            <div
                key={message.id}
                className={`flex ${isAgent ? "justify-start" : "justify-end"}`}
            >
                {/* Agent avatar */}
                {isAgent && !isConsecutive && (
                    <div className={`w-8 h-8 rounded-full ${colors.agentIcon} flex items-center justify-center mr-2 mt-2`}>
                        <span className="text-xs font-medium">
                            {conversation?.agent_name?.substring(0, 1).toUpperCase() || "A"}
                        </span>
                    </div>
                )}
                {isAgent && isConsecutive && <div className="w-8 mr-2"></div>}

                {/* Message bubble */}
                <div
                    className={`relative px-4 py-2 rounded-2xl max-w-[85%] shadow-sm ${isAgent
                            ? `${colors.agentBubble} border ${colors.agentText} rounded-tl-none`
                            : `${colors.userBubble} ${colors.userText} rounded-tr-none`
                        } ${isConsecutive ? 'mt-1' : 'mt-4'}`}
                >
                    {/* Sender label */}
                    {!isConsecutive && (
                        <div className={`absolute ${isAgent ? "-top-4 left-0" : "-top-4 right-0"} text-xs font-semibold ${isAgent ? colors.agentLabel : colors.userLabel}`}>
                            {isAgent ? conversation?.agent_name || "AI" : "You"}
                        </div>
                    )}

                    {/* Message content */}
                    <div className="whitespace-pre-wrap text-sm">
                        {isAgent ? (
                            <div className="prose prose-sm max-w-none prose-headings:text-blue-800 prose-a:text-blue-600">
                                <ReactMarkdown
                                    components={{
                                        a: ({ node, ...props }) => (
                                            <a {...props} target="_blank" rel="noopener noreferrer" />
                                        ),
                                    }}
                                >
                                    {message.content}
                                </ReactMarkdown>
                            </div>
                        ) : (
                            <p className="break-words">{message.content}</p>
                        )}
                    </div>

                    {/* Timestamp and sender type */}
                    <div className={`text-[10px] mt-1 text-right ${isAgent ? "text-blue-400" : "text-indigo-200"}`}>
                        {format(new Date(message.timestamp), 'h:mm a')} - {isAgent ? 'AI' : 'Human'}
                    </div>

                    {/* Chat bubble pointer */}
                    {!isConsecutive && (
                        <div
                            className={`absolute -top-2 ${isAgent ? "left-[-8px]" : "right-[-8px]"} w-4 h-4 overflow-hidden`}
                        >
                            <div
                                className={`absolute ${isAgent
                                    ? `${colors.agentBubble} border border-blue-200`
                                    : colors.userBubble
                                    }`}
                                style={{
                                    top: '50%',
                                    left: '50%',
                                    transform: 'translate(-50%, -50%) rotate(45deg)',
                                    width: '12px',
                                    height: '12px'
                                }}
                            />
                        </div>
                    )}
                </div>

                {/* User avatar */}
                {!isAgent && !isConsecutive && (
                    <div className={`w-8 h-8 rounded-full ${colors.userIcon} ml-2 flex items-center justify-center mt-2`}>
                        <span className="text-xs font-medium">U</span>
                    </div>
                )}
                {!isAgent && isConsecutive && <div className="w-8 ml-2"></div>}
            </div>
        );
    };

    // Empty state
    if (!conversation) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                    <SendHorizontal className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium mb-1">No conversation selected</h3>
                <p className="text-muted-foreground max-w-md">
                    Select a conversation from the list to view messages
                </p>
            </div>
        );
    }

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

            {/* Messages section */}
            <ScrollArea className="flex-1 px-4 py-4">
                {isLoading ? (
                    <div className="flex justify-center items-center h-full">
                        <Spinner size="sm" />
                    </div>
                ) : messages.length === 0 ? (
                    <div className="text-center text-muted-foreground p-4">
                        No messages yet in this conversation.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {messages.map((message, index) => renderMessage(message, index))}
                        <div ref={messagesEndRef} />
                    </div>
                )}
            </ScrollArea>

            {/* Message input */}
            <div className="p-4 border-t mt-auto">
                <div className="flex gap-2">
                    <Textarea
                        placeholder={conversation.state === 'completed'
                            ? "This conversation is closed"
                            : "Type your message..."}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        className="min-h-[60px] resize-none"
                        disabled={conversation.state !== 'open' || isSending}
                    />
                    <Button
                        onClick={handleSendMessage}
                        className="self-end"
                        disabled={conversation.state !== 'open' || !newMessage.trim() || isSending}
                    >
                        {isSending ? <Spinner size="sm" /> : <SendHorizontal className="h-5 w-5" />}
                    </Button>
                </div>
                {conversation.state !== 'open' && (
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                        This conversation has been completed and cannot be reopened
                    </p>
                )}
            </div>
        </div>
    );
};

export default ConversationDetails; 