import { useState, useEffect, useRef } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SendHorizontal, ChevronRight, ChevronDown, UserRound, Building, MapPin, Calendar, Mail, Package, DollarSign, ClipboardList, BarChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Conversation } from "@/pages/Inbox-new";
import ReactMarkdown from 'react-markdown';
import { format } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useDataFetching, FormFieldValue } from "@/hooks/chat/useDataFetching";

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

// Priority badge colors
const priorityColors = {
    HIGH: "bg-red-100 text-red-800 border-red-200",
    MEDIUM: "bg-yellow-100 text-yellow-800 border-yellow-200",
    LOW: "bg-green-100 text-green-800 border-green-200",
};

// Classification badge colors
const intentColors = {
    INQUIRY: "bg-blue-100 text-blue-800",
    SALES_LEAD: "bg-purple-100 text-purple-800",
    SUPPORT: "bg-amber-100 text-amber-800",
    COMPLAINT: "bg-red-100 text-red-800",
    FEEDBACK: "bg-green-100 text-green-800",
    CONSULTATION: "bg-teal-100 text-teal-800",
    SCHEDULING: "bg-indigo-100 text-indigo-800",
    OTHER: "bg-gray-100 text-gray-800",
};

// Message type with clear sender identification
interface Message {
    id: string;
    content: string;
    sender: "user" | "agent" | "system";
    timestamp: string;
}

// Form field interface
interface FormField {
    id: string;
    title: string;
    value: string;
}

// Interface for conversation metadata containing extracted entities and classification
interface ConversationMetadata {
    extracted_entities?: {
        people: string[];
        organizations: string[];
        locations: string[];
        dates_times: string[];
        contact_info: string[];
        products_services: string[];
        amounts: string[];
        [key: string]: string[];
    };
    classification?: {
        intent: 'INQUIRY' | 'SALES_LEAD' | 'SUPPORT' | 'COMPLAINT' | 'FEEDBACK' | 'CONSULTATION' | 'SCHEDULING' | 'OTHER';
        priority: 'HIGH' | 'MEDIUM' | 'LOW';
    };
    last_processed?: string;
}

interface ConversationDetailsProps {
    conversation?: Conversation | null;
}

// Component to display extracted entities with collapsible sections
const EntityList = ({ entities }: { entities?: Record<string, string[]> }) => {
    if (!entities) return null;

    const entitySections = [
        { key: 'people', icon: <UserRound className="h-4 w-4" />, title: 'People' },
        { key: 'organizations', icon: <Building className="h-4 w-4" />, title: 'Organizations' },
        { key: 'locations', icon: <MapPin className="h-4 w-4" />, title: 'Locations' },
        { key: 'dates_times', icon: <Calendar className="h-4 w-4" />, title: 'Dates & Times' },
        { key: 'contact_info', icon: <Mail className="h-4 w-4" />, title: 'Contact Info' },
        { key: 'products_services', icon: <Package className="h-4 w-4" />, title: 'Products & Services' },
        { key: 'amounts', icon: <DollarSign className="h-4 w-4" />, title: 'Amounts' },
    ];

    const hasEntities = Object.values(entities).some(arr => arr && arr.length > 0);
    
    if (!hasEntities) {
        return <p className="text-sm text-muted-foreground">No entities detected in this conversation.</p>;
    }

    return (
        <div className="space-y-2">
            {entitySections.map(section => {
                const items = entities[section.key] || [];
                if (items.length === 0) return null;
                
                return (
                    <Collapsible key={section.key} className="border rounded-md">
                        <CollapsibleTrigger className="flex items-center justify-between w-full p-3 text-sm hover:bg-muted/50">
                            <div className="flex items-center gap-2">
                                {section.icon}
                                <span className="font-medium">{section.title}</span>
                                <Badge variant="outline" className="ml-2">{items.length}</Badge>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 transition-transform duration-200 ui-open:rotate-90" />
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                            <div className="p-3 pt-0 border-t">
                                <ul className="space-y-1">
                                    {items.map((item, i) => (
                                        <li key={i} className="text-sm py-1 pl-6">
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>
                );
            })}
        </div>
    );
};

// Component to display conversation summary, classification, and form fields
const ExtractedDataPanel = ({ 
    conversation, 
    formFields 
}: { 
    conversation?: Conversation | null;
    formFields: FormField[];
}) => {
    // Skip rendering if no conversation
    if (!conversation) return null;

    // Parse metadata from conversation
    const metadata = conversation?.metadata as ConversationMetadata || {};
    const { classification, extracted_entities } = metadata;

    return (
        <Tabs defaultValue="summary" className="w-full">
            <TabsList className="grid grid-cols-3 mb-4">
                <TabsTrigger value="summary">Summary</TabsTrigger>
                <TabsTrigger value="entities">Entities</TabsTrigger>
                <TabsTrigger value="formFields">Form Data</TabsTrigger>
            </TabsList>

            <TabsContent value="summary" className="space-y-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <ClipboardList className="h-5 w-5" />
                            Conversation Summary
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {conversation.summary ? (
                            <div className="prose prose-sm max-w-none">
                                <ReactMarkdown>
                                    {conversation.summary}
                                </ReactMarkdown>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">No summary available for this conversation.</p>
                        )}
                    </CardContent>
                </Card>

                {classification && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <BarChart className="h-5 w-5" />
                                Classification
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">Intent:</span>
                                <Badge className={intentColors[classification.intent]}>
                                    {classification.intent.replace('_', ' ')}
                                </Badge>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">Priority:</span>
                                <Badge className={priorityColors[classification.priority]}>
                                    {classification.priority}
                                </Badge>
                            </div>
                            {metadata.last_processed && (
                                <div className="text-xs text-muted-foreground mt-2 text-right">
                                    Last processed: {new Date(metadata.last_processed).toLocaleString()}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
            </TabsContent>

            <TabsContent value="entities">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Named Entities</CardTitle>
                        <CardDescription>
                            Key information extracted from the conversation
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <EntityList entities={extracted_entities} />
                    </CardContent>
                </Card>
            </TabsContent>

            <TabsContent value="formFields">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Form Data</CardTitle>
                        <CardDescription>
                            Structured data extracted from the conversation
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {formFields.length > 0 ? (
                            <div className="space-y-3">
                                {formFields.map((field) => (
                                    <div key={field.id} className="border rounded-md p-3">
                                        <div className="font-medium text-sm">{field.title}</div>
                                        <div className="mt-1 text-sm break-words">{field.value}</div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">No form data extracted from this conversation.</p>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
    );
};

const ConversationDetails = ({ conversation }: ConversationDetailsProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const { getConversationDetails } = useDataFetching();
    const [newMessage, setNewMessage] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);
    const [formFields, setFormFields] = useState<FormField[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [showExtractedData, setShowExtractedData] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Debug helper function
    const logMessageInfo = (prefix: string, msg: any) => {
        console.log(`${prefix}: id=${msg.id}, sender=${msg.sender || msg.role}, content="${msg.content.substring(0, 30)}${msg.content.length > 30 ? '...' : ''}"`);
    };

    // Fetch messages and form fields when conversation changes
    useEffect(() => {
        const fetchConversationData = async () => {
            if (!conversation?.id) return;

            try {
                setIsLoading(true);

                // Fetch messages
                const { data, error } = await supabase
                    .from('messages')
                    .select('*')
                    .eq('conversation_id', conversation.id)
                    .order('created_at', { ascending: true });

                if (error) throw error;

                if (data) {
                    const formattedMessages: Message[] = data.map(msg => {
                        const sender = msg.role === 'user' ? 'user' :
                            msg.role === 'assistant' ? 'agent' : 'system';
                        return {
                            id: msg.id,
                            content: msg.content,
                            sender: sender,
                            timestamp: msg.created_at
                        };
                    });
                    setMessages(formattedMessages);
                }

                // Fetch form fields and conversation details
                const result = await getConversationDetails(conversation.id);
                if (result.success && result.data) {
                    // Process form field values
                    const fieldValues = result.data.fieldValues;
                    const extractedFields = Object.values(fieldValues).map(field => ({
                        id: field.id,
                        title: field.title,
                        value: field.value
                    }));
                    setFormFields(extractedFields);
                }
            } catch (error: unknown) {
                console.error("Error fetching conversation data:", error);
                toast({
                    variant: "destructive",
                    title: "Failed to load conversation data",
                    description: error instanceof Error ? error.message : "An unexpected error occurred"
                });
            } finally {
                setIsLoading(false);
            }
        };

        if (conversation) {
            fetchConversationData();
        } else {
            setMessages([]);
            setFormFields([]);
        }
    }, [conversation, toast, getConversationDetails]);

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
                    const sender = newMessage.role === 'user' ? 'user' :
                        newMessage.role === 'assistant' ? 'agent' : 'system';

                    logMessageInfo("Real-time message", {
                        ...newMessage,
                        sender,
                        originalRole: newMessage.role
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
                        role: 'user'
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
                                <ReactMarkdown>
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
                            {conversation.user_name?.substring(0, 1).toUpperCase() || "?"}
                        </div>
                    </Avatar>
                    <div>
                        <h3 className="font-semibold text-foreground">{conversation.user_name || "Anonymous"}</h3>
                        <div className="flex items-center gap-2">
                            <p className="text-xs text-muted-foreground">
                                {conversation.user_email || "No email"} •
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Last active: {new Date(conversation.last_message_at || conversation.updated_at).toLocaleString()}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {conversation.state === 'completed' && (
                        <Badge variant="secondary">Completed</Badge>
                    )}
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setShowExtractedData(!showExtractedData)}
                    >
                        {showExtractedData ? (
                            <ChevronDown className="h-4 w-4 mr-1" />
                        ) : (
                            <ChevronRight className="h-4 w-4 mr-1" />
                        )}
                        {showExtractedData ? "Hide Details" : "Show Details"}
                    </Button>
                </div>
            </div>

            {/* Extracted data panel */}
            {showExtractedData && (
                <div className="border-b p-4 bg-muted/10">
                    <ExtractedDataPanel 
                        conversation={conversation} 
                        formFields={formFields} 
                    />
                </div>
            )}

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