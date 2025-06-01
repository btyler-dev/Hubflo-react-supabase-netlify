import { useState, useEffect, useRef } from "react";
import { MessageSquare, Search, Info, User, Calendar, ClipboardList, ChevronDown, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { useLocation, useNavigate } from "react-router-dom";
import { 
    Select, 
    SelectContent, 
    SelectItem, 
    SelectTrigger, 
    SelectValue 
} from "@/components/ui/select";

import { format } from "date-fns";
import MainLayout from "@/components/layout/MainLayout";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from 'react-markdown';
import { inboxService } from "@/services/inboxService";
import { useAuth } from "@/contexts/AuthContext";
import { Tables } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

// Define a set of vibrant, modern colors for UI elements
const colors = {
    agentBubble: "bg-blue-50 border-blue-200",
    agentText: "text-blue-800",
    agentIcon: "bg-blue-100 text-blue-600",
    userBubble: "bg-indigo-600",
    userText: "text-white",
    userIcon: "bg-indigo-700 text-white",
    formFieldBg: "bg-violet-50",
    formFieldIcon: "bg-violet-100 text-violet-600",
    formFieldCard: "bg-white shadow-sm",
    summaryBg: "bg-emerald-50",
    summaryIcon: "bg-emerald-100 text-emerald-600",
    selectedConversation: "border-l-2 border-indigo-500 bg-indigo-50",
    conversationHover: "hover:bg-slate-50",
    messageCount: "bg-indigo-100 text-indigo-700"
};

// Extended conversation type with all analytics fields
export type Conversation = Partial<Tables<"conversations">> & {
    agent_name?: string;
    avatar_url?: string | null;
    user_name?: string;
    user_email?: string | null;
    last_message?: string;
    last_message_at?: string;
    message_count?: number;
    form_field_values?: Record<string, string>;
    form_fields?: Record<string, string>;
    is_anonymous?: boolean;
    title?: string; // Agent title
    first_user_message?: string; // First message from the user
    // Analytics fields from the database
    priority?: "low" | "medium" | "high" | "urgent" | null;
    next_step?: string | null;
    intent?: string | null;
    summary?: string | null;
    tags?: string[] | null;
    sentiment?: "positive" | "neutral" | "negative" | "unknown" | null;
    user_type?: "lead" | "client" | "unknown" | null;
    estimated_time_saved?: number | null;
    // Extraction status fields
    extracted_fields_status?: "success" | "fail" | null;
    extracted_information_status?: "success" | "fail" | null;
};

// Define message type to match exactly what we need
interface Message {
    id: string;
    created_at: string;
    sender_type: "user" | "ai";
    content: string;
}

// Database message structure (may include more fields than we need)
interface DatabaseMessage {
    id: string;
    created_at: string;
    content: string;
    role?: string; // This might be in the API response
    sender_type?: "user" | "ai" | "agent_chat_user";
    conversation_id?: string;
    [key: string]: unknown; // For any other fields
}

interface FormField {
    field_id: string;
    title: string;
    value: string;
}

// Types for API responses
interface ConversationDetailsResponse {
    conversation: Partial<Tables<"conversations">>;
    messages: DatabaseMessage[];
    formFields: FormField[];
    agentInfo?: {
        agent_name?: string;
        avatar_url?: string;
        title?: string;
    };
    userInfo?: {
        name?: string;
        email?: string;
    };
}

// Chat message bubble component for /chat style
const ChatMessageBubble = ({
    content,
    senderType,
    timestamp,
    agentName,
    agentAvatar,
    brandColor = "#060520"
}: {
    content: string;
    senderType: "user" | "ai" | "system";
    timestamp: string;
    agentName?: string;
    agentAvatar?: string;
    brandColor?: string;
}) => {
    // For system messages
    if (senderType === "system") {
        return (
            <div className="text-center text-sm text-muted-foreground py-2">
                {content}
            </div>
        );
    }

    // For user messages
    if (senderType === "user") {
        return (
            <div className="flex justify-end">
                <div
                    className="px-4 py-3 rounded-[7px] max-w-[80%]"
                    style={{
                        backgroundColor: brandColor || "#060520",
                        color: "#FFFFFF"
                    }}
                >
                    {content}
                </div>
            </div>
        );
    }

    // For agent messages
    return (
        <div className="flex items-start gap-2">
            <Avatar className="h-8 w-8">
                {agentAvatar ? (
                    <AvatarImage src={agentAvatar} alt={agentName || 'AI'} />
                ) : (
                    <AvatarFallback>
                        {(agentName || 'AI').substring(0, 2)}
                    </AvatarFallback>
                )}
            </Avatar>
            <div className="bg-[#f2f2f2] p-3 rounded-[7px] max-w-[80%] text-black prose prose-sm border-none">
                <ReactMarkdown>
                    {content}
                </ReactMarkdown>
            </div>
        </div>
    );
};

// Chat messages container component
const ChatMessages = ({
    messages,
    isLoading,
    agentName,
    agentAvatar,
    brandColor
}: {
    messages: Message[];
    isLoading: boolean;
    agentName?: string;
    agentAvatar?: string;
    brandColor?: string;
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const [autoScroll, setAutoScroll] = useState(true);

    // Track manual scroll position
    useEffect(() => {
        const container = chatContainerRef.current;
        if (!container) return;

        const onScroll = () => {
            const atBottom =
                Math.abs(
                    container.scrollHeight - container.scrollTop - container.clientHeight
                ) < 50;
            setAutoScroll(atBottom);
        };

        container.addEventListener("scroll", onScroll);
        return () => container.removeEventListener("scroll", onScroll);
    }, []);

    // Actual scroll - only scroll the messages container, not the window
    const scrollToBottom = () => {
        const container = chatContainerRef.current;
        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    };

    useEffect(() => {
        if (autoScroll && chatContainerRef.current && messages.length > 0) {
            // Use a short timeout to ensure the DOM has updated
            setTimeout(scrollToBottom, 100);
        }
    }, [messages, isLoading, autoScroll]);

    return (
        <div className="h-full w-full absolute inset-0">
            {/* Scroll container */}
            <div
                ref={chatContainerRef}
                className="h-full w-full overflow-y-auto p-4 space-y-4"
                style={{ scrollBehavior: 'smooth' }}
            >
                {/* Message content */}
                {messages.length === 0 && !isLoading ? (
                    <div className="flex items-center justify-center py-10">
                        <p className="text-muted-foreground">
                            No messages in this conversation yet.
                        </p>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <ChatMessageBubble
                            key={msg.id}
                            content={msg.content}
                            senderType={msg.sender_type}
                            timestamp={msg.created_at}
                            agentName={agentName}
                            agentAvatar={agentAvatar}
                            brandColor={brandColor}
                        />
                    ))
                )}

                {/* Typing indicator */}
                {isLoading && (
                    <div className="flex items-start">
                        <div className="flex items-center p-3 rounded-[7px] max-w-[80%] bg-[#f2f2f2]">
                            <div className="typing-animation flex space-x-1">
                                <div
                                    className="dot w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                                    style={{ animationDelay: "0ms" }}
                                />
                                <div
                                    className="dot w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                                    style={{ animationDelay: "150ms" }}
                                />
                                <div
                                    className="dot w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                                    style={{ animationDelay: "300ms" }}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Anchor for scroll-to-bottom */}
                <div ref={messagesEndRef} className="h-1" />
            </div>

            {/* Floating "scroll to latest" button */}
            {!autoScroll && messages.length > 0 && (
                <Button
                    onClick={() => {
                        scrollToBottom();
                        setAutoScroll(true);
                    }}
                    className="absolute bottom-4 right-4 h-10 w-10 p-2 rounded-full shadow-md z-20"
                    style={{ backgroundColor: brandColor || "#060520", color: "#FFFFFF" }}
                    aria-label="Scroll to latest messages"
                >
                    <ChevronDown size={20} />
                </Button>
            )}
        </div>
    );
};

// Cache key for sessionStorage
const INBOX_CACHE_KEY = 'inbox_conversations_cache';
const INBOX_CACHE_TIMESTAMP_KEY = 'inbox_conversations_timestamp';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds

const InboxNew = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [conversationMessages, setConversationMessages] = useState<Message[]>([]);
    const [conversationFormFields, setConversationFormFields] = useState<FormField[]>([]);
    const [conversationInfo, setConversationInfo] = useState<Conversation | null>(null);
    const [loadingConversation, setLoadingConversation] = useState(false);
    const [forceRefresh, setForceRefresh] = useState(false);
    const [agents, setAgents] = useState<Array<{id: string; agent_name: string; title?: string}>>([]);
    const [selectedAgentId, setSelectedAgentId] = useState<string>("all");
    const [loadingAgents, setLoadingAgents] = useState(false);

    // Parse URL query parameters for agent filtering
    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const agentParam = queryParams.get('agent');
        if (agentParam) {
            setSelectedAgentId(agentParam);
        }
    }, [location.search]);

    // Update URL when agent filter changes
    useEffect(() => {
        if (selectedAgentId === 'all') {
            navigate('/inbox', { replace: true });
        } else {
            navigate(`/inbox?agent=${selectedAgentId}`, { replace: true });
        }
    }, [selectedAgentId, navigate]);

    // Fetch agents for the filter dropdown
    useEffect(() => {
        const fetchAgents = async () => {
            try {
                setLoadingAgents(true);
                if (!user?.id) return;

                // Get user's organization id from profile
                const { data: profileData, error: profileError } = await supabase
                    .from("profiles")
                    .select("organization_id")
                    .eq("id", user.id)
                    .single();

                if (profileError || !profileData?.organization_id) {
                    console.error("Error fetching user profile:", profileError);
                    return;
                }

                const organizationId = profileData.organization_id;

                // Get all agents belonging to the organization
                const { data: agentsData, error: agentsError } = await supabase
                    .from("agents")
                    .select("id, agent_name, title")
                    .eq("organization_id", organizationId);

                if (agentsError || !agentsData) {
                    console.error("Error fetching organization agents:", agentsError);
                    return;
                }

                setAgents(agentsData);
            } catch (error) {
                console.error("Error fetching agents:", error);
            } finally {
                setLoadingAgents(false);
            }
        };

        fetchAgents();
    }, [user]);

    // Helper function to save conversations to cache
    const saveConversationsToCache = (data: Conversation[]) => {
        try {
            sessionStorage.setItem(INBOX_CACHE_KEY, JSON.stringify(data));
            sessionStorage.setItem(INBOX_CACHE_TIMESTAMP_KEY, Date.now().toString());
        } catch (error) {
            console.error('Error saving conversations to cache:', error);
        }
    };

    // Helper function to get conversations from cache
    const getConversationsFromCache = (): { data: Conversation[] | null; isStale: boolean } => {
        try {
            const cachedData = sessionStorage.getItem(INBOX_CACHE_KEY);
            const timestamp = sessionStorage.getItem(INBOX_CACHE_TIMESTAMP_KEY);

            if (!cachedData || !timestamp) {
                return { data: null, isStale: true };
            }

            const isStale = Date.now() - parseInt(timestamp) > CACHE_TTL;
            return {
                data: JSON.parse(cachedData) as Conversation[],
                isStale
            };
        } catch (error) {
            console.error('Error retrieving conversations from cache:', error);
            return { data: null, isStale: true };
        }
    };

    // Fetch conversations when the component mounts
    useEffect(() => {
        const fetchConversations = async () => {
            try {
                // First check if we have a valid cache
                if (!forceRefresh) {
                    const { data: cachedData, isStale } = getConversationsFromCache();

                    if (cachedData && !isStale) {
                        console.log("Using cached conversations:", cachedData.length);
                        setConversations(cachedData);
                        setIsLoading(false);
                        return;
                    }
                }

                setIsLoading(true);

                if (!user?.id) {
                    console.log("No user ID available, unable to fetch conversations");
                    return;
                }

                console.log("Fetching conversations for user:", user.id);

                // Use the inbox service
                const { data: conversationsData, error } = await inboxService.getConversations();

                if (error) {
                    throw error;
                }

                console.log("Retrieved conversations:", conversationsData?.length || 0);

                // Update the conversations mapping
                if (conversationsData) {
                    const typedConversations = conversationsData.map(conv => ({
                        ...conv,
                        created_at: conv.created_at || conv.last_message_at || new Date().toISOString(),
                        // Convert the conversationData to the new flattened format
                        agent_name: conv.agent_name || "Agent",
                        avatar_url: conv.avatar_url || null,
                        user_name: conv.user_name || "User",
                        user_email: conv.user_email || null
                    }));

                    setConversations(typedConversations);

                    // Save to cache
                    saveConversationsToCache(typedConversations);
                } else {
                    setConversations([]);
                }
            } catch (error: unknown) {
                const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred";
                console.error("Error fetching conversations:", error);
                toast({
                    variant: "destructive",
                    title: "Failed to load conversations",
                    description: errorMessage
                });
            } finally {
                setIsLoading(false);
                setForceRefresh(false);
            }
        };

        if (user?.id) {
            fetchConversations();
        } else {
            setIsLoading(false);
        }
    }, [user, toast, forceRefresh]);

    // Add a manual refresh function
    const handleRefresh = () => {
        setForceRefresh(true);
    };

    // Handle conversation selection
    const handleSessionClick = async (sessionId: string) => {
        if (sessionId === selectedConversationId) return;

        // Prevent scroll jump
        const currentScroll = window.scrollY;

        setSelectedConversationId(sessionId);
        setLoadingConversation(true);

        try {
            const { data, error } = await inboxService.getConversationDetails(sessionId);

            if (error) throw error;
            if (!data) throw new Error("No conversation data returned");

            // Create a properly typed conversation object from API response
            const conversationData = data.conversation;
            const typedConversation = {
                ...conversationData,
                id: conversationData.id || "",
                agent_id: conversationData.agent_id || "",
                state: (conversationData.state as 'open' | 'completed') || 'open',
                created_at: conversationData.created_at || new Date().toISOString(),
                // Get agent information
                agent_name: data.agentInfo?.agent_name || "Agent",
                avatar_url: data.agentInfo?.avatar_url,
                title: data.agentInfo?.title || "",
                // Get user information
                user_name: data.userInfo?.name || conversationData.user_id || "User",
                user_email: data.userInfo?.email
            } as Conversation;

            setConversationInfo(typedConversation);

            // Map the messages to our expected format
            if (data.messages) {
                const typedMessages: Message[] = data.messages.map(msg => {
                    // Determine the sender type based on available data
                    let senderType: "user" | "ai" = "user"; // Default to user

                    if (msg.sender_type) {
                        // Map from database sender_type to our types
                        senderType = msg.sender_type === "user" || msg.sender_type === "agent_chat_user"
                            ? "user"
                            : "ai";
                    }

                    return {
                        id: msg.id || String(Date.now()),
                        created_at: msg.created_at || new Date().toISOString(),
                        sender_type: senderType,
                        content: msg.content || ''
                    };
                });

                setConversationMessages(typedMessages);
            } else {
                setConversationMessages([]);
            }

            setConversationFormFields(data.formFields || []);

        } catch (err) {
            console.error("Error loading conversation:", err);
            toast({
                variant: "destructive",
                title: "Error loading conversation",
                description: "Failed to load conversation details"
            });
        } finally {
            setLoadingConversation(false);

            // Restore scroll position to prevent jumping
            window.scrollTo(0, currentScroll);
        }
    };

    // Filter conversations based on search term and agent filter
    const filteredConversations = conversations
        // First filter out anonymous conversations (those without an agent_chat_user_id)
        .filter(conv => conv.agent_chat_user_id && conv.agent_chat_user_id.trim() !== '')
        // Then filter by agent if selected
        .filter(conv => selectedAgentId === 'all' || conv.agent_id === selectedAgentId)
        // Then apply search term filter
        .filter(conv => {
            if (!searchTerm) return true;
            
            const summaryMatch = (conv.summary ?? "").toLowerCase().includes(searchTerm.toLowerCase());

            // Check form_fields if it exists
            const fieldMatch = conv.form_fields && Object.values(conv.form_fields).some(value =>
                typeof value === 'string' && value.toLowerCase().includes(searchTerm.toLowerCase())
            );

            return summaryMatch || fieldMatch || false;
        });

    // Listen for real-time updates to conversations
    useEffect(() => {
        const channel = supabase
            .channel('public:conversations')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'conversations'
                },
                (payload) => {
                    // Only react to changes if conversations have been loaded
                    if (conversations.length === 0) return;

                    if (payload.eventType === 'UPDATE') {
                        const updatedConversation = payload.new as Partial<Conversation>;

                        // Update conversation in the list
                        const updatedConversations = conversations.map(conv =>
                            conv.id === updatedConversation.id
                                ? { ...conv, state: updatedConversation.state as 'open' | 'completed' }
                                : conv
                        );

                        setConversations(updatedConversations);

                        // Update the cache with the new data
                        saveConversationsToCache(updatedConversations);

                        // Update selected conversation if it's the one that changed
                        if (selectedConversationId === updatedConversation.id) {
                            setConversationInfo(prev => prev ? { ...prev, state: updatedConversation.state as 'open' | 'completed' } : null);
                        }
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [conversations.length, selectedConversationId, conversations]);

    // Force refresh on mount to get updated data
    useEffect(() => {
        setForceRefresh(true);
    }, []);

    return (
        <MainLayout>
            <div className="flex h-full w-full absolute inset-0 overflow-hidden">
                {/* Left column - Conversation list (25%) */}
                <div className="w-1/4 border-r flex flex-col bg-white h-full">
                    <div className="p-3 border-b bg-slate-50 flex-shrink-0 flex justify-between items-center pt-6">
                        <div className="relative flex-1 mr-2">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                            <Input
                                placeholder="Search conversations..."
                                className="pl-8 border-slate-200 focus-visible:ring-indigo-500"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center">
                            <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
                                <SelectTrigger className="ml-2 w-[140px]">
                                    <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                                    <SelectValue placeholder="Filter by agent..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Agents</SelectItem>
                                    {agents.map(agent => (
                                        <SelectItem key={agent.id} value={agent.id}>
                                            {agent.agent_name || agent.title || "Unnamed Agent"}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex-1 overflow-auto min-h-0">
                        {isLoading ? (
                            <div className="flex justify-center py-12">
                                <Spinner size="lg" className="text-indigo-600" />
                            </div>
                        ) : filteredConversations.length === 0 ? (
                            <div className="p-6">
                                <EmptyState
                                    icon={MessageSquare}
                                    title={searchTerm ? "No matching conversations" : "No conversations yet"}
                                    description={searchTerm
                                        ? "Try a different search term"
                                        : "When users chat with your agents, conversations will appear here."
                                    }
                                    iconClassName="text-indigo-400"
                                />
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {filteredConversations.map((conversation) => (
                                    <div
                                        key={conversation.id}
                                        className={`p-4 ${colors.conversationHover} cursor-pointer transition-colors ${selectedConversationId === conversation.id ? colors.selectedConversation : ""
                                            }`}
                                        onClick={() => handleSessionClick(conversation.id)}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-full ${colors.agentIcon} flex items-center justify-center`}>
                                                <User className="h-4 w-4" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[14px] font-semibold truncate text-slate-800">
                                                        {conversation.user_name || conversation.user_id || "Anonymous User"}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                                        {format(new Date(conversation.created_at), 'MMM d, h:mm a')}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pl-11">
                                            {/* If completed, show summary or first user message */}
                                            {conversation.state === 'completed' && (
                                                <div className="text-[12px] text-gray-500 line-clamp-2 mb-1" 
                                                    onClick={() => console.log("Conversation data:", conversation.id, {
                                                        summary: conversation.summary,
                                                        first_user_message: conversation.first_user_message,
                                                        last_message: conversation.last_message
                                                    })}>
                                                    {conversation.summary || conversation.first_user_message || conversation.last_message || "No content available"}
                                                </div>
                                            )}
                                            
                                            {conversation.state !== 'completed' && (
                                                <div className="mb-1">
                                                    <span className="text-xs px-1.5 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700">
                                                        In progress
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Middle column - Chat messages (45%) */}
                <div className="w-[45%] flex flex-col bg-white h-full">
                    {!selectedConversationId ? (
                        <div className="flex-1 flex items-center justify-center p-6 text-center">
                            <div>
                                <MessageSquare className="h-12 w-12 mx-auto mb-4 text-indigo-300" />
                                <h3 className="text-lg font-medium mb-1 text-slate-800">Select a conversation</h3>
                                <p className="text-slate-500 text-sm max-w-md">
                                    Choose a conversation from the list to view the details
                                </p>
                            </div>
                        </div>
                    ) : loadingConversation ? (
                        <div className="flex-1 flex items-center justify-center">
                            <Spinner size="lg" className="text-indigo-600" />
                        </div>
                    ) : (
                        <div className="flex flex-col h-full relative">
                            {/* Conversation header */}
                            <div className="p-4 border-b bg-white flex items-center justify-between flex-shrink-0">
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-12 w-12 border-2 border-blue-100">
                                        {conversationInfo?.avatar_url ? (
                                            <AvatarImage src={conversationInfo.avatar_url} alt={conversationInfo.agent_name || "Agent"} />
                                        ) : (
                                            <AvatarFallback className={`${colors.agentIcon}`}>
                                                {conversationInfo?.agent_name?.substring(0, 2) || "AI"}
                                            </AvatarFallback>
                                        )}
                                    </Avatar>
                                    <div>
                                        <div className="flex items-center">
                                            <h3 className="text-xl font-bold mb-1" style={{ color: "#0a2472" }}>
                                                {conversationInfo?.user_name || "User"}
                                            </h3>
                                            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                {conversationInfo?.agent_name || "Agent"}{conversationInfo?.title ? ` - ${conversationInfo.title}` : ""}
                                            </span>
                                        </div>
                                        <div className="text-xs text-slate-500 flex items-center gap-2">
                                            <span className="flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                {format(new Date(conversationInfo?.created_at || new Date()), 'MMM d, yyyy')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium capitalize ${conversationInfo?.state === 'completed'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                        }`}>
                                        {conversationInfo?.state || 'open'}
                                    </span>
                                </div>
                            </div>

                            {/* Messages section with scrollable container */}
                            <div className="flex-1 min-h-0 relative">
                                <ChatMessages
                                    messages={conversationMessages}
                                    isLoading={loadingConversation}
                                    agentName={conversationInfo?.agent_name}
                                    agentAvatar={conversationInfo?.avatar_url}
                                    brandColor="#060520"
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Right column - Summary and details (30%) */}
                <div className="w-[30%] flex flex-col border-l bg-white h-full">
                    {!selectedConversationId ? (
                        <div className="flex-1 flex items-center justify-center p-6 text-center">
                            <div>
                                <Info className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                                <h3 className="text-lg font-medium mb-1 text-slate-800">Conversation Details</h3>
                                <p className="text-slate-500 text-sm max-w-md">
                                    Select a conversation to view details
                                </p>
                            </div>
                        </div>
                    ) : loadingConversation ? (
                        <div className="flex-1 flex items-center justify-center">
                            <Spinner size="lg" className="text-indigo-600" />
                        </div>
                    ) : (
                        <div className="flex flex-col h-full">
                            <div className="p-4 border-b bg-slate-50 flex-shrink-0">
                                <h3 className="text-lg font-medium text-slate-800 mb-1">Conversation Analytics</h3>
                                <p className="text-sm text-slate-500">
                                    AI-extracted insights and conversation data
                                </p>
                            </div>

                            <div className="flex-1 overflow-auto min-h-0">
                                {/* Priority & Basic Info Section */}
                                <div className="p-4 border-b bg-gradient-to-r from-indigo-50 to-blue-50">
                                    <div className="grid grid-cols-2 gap-4">
                                        {/* Priority */}
                                        <div className="bg-white rounded-lg p-3 shadow-sm border">
                                            <h4 className="text-xs font-medium text-slate-500 mb-1">Priority</h4>
                                            {conversationInfo?.priority ? (
                                                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium capitalize ${
                                                    conversationInfo.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                                                    conversationInfo.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                                                    conversationInfo.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-green-100 text-green-800'
                                                }`}>
                                                    {conversationInfo.priority}
                                                </span>
                                            ) : (
                                                <span className="text-sm text-slate-400">Not set</span>
                                            )}
                                        </div>

                                        {/* Status */}
                                        <div className="bg-white rounded-lg p-3 shadow-sm border">
                                            <h4 className="text-xs font-medium text-slate-500 mb-1">Status</h4>
                                            <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium capitalize ${
                                                conversationInfo?.state === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                            }`}>
                                                {conversationInfo?.state || 'open'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* User Analysis Section */}
                                <div className="p-4 border-b">
                                    <div className="flex items-start gap-3 mb-3">
                                        <div className="rounded-full bg-indigo-50 p-2">
                                            <User className="h-4 w-4 text-indigo-600" />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-medium text-slate-800">User Profile</h4>
                                            <p className="text-xs text-slate-500">Contact and classification</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3 pl-11">
                                        {/* User Name & Email */}
                                        <div className="bg-slate-50 rounded-md p-3">
                                            <div className="space-y-1">
                                                <div>
                                                    <span className="text-xs font-medium text-slate-500">Name: </span>
                                                    <span className="text-sm text-slate-800">{conversationInfo?.user_name || conversationInfo?.user_id || "Anonymous User"}</span>
                                                </div>
                                                {conversationInfo?.user_email && (
                                                    <div>
                                                        <span className="text-xs font-medium text-slate-500">Email: </span>
                                                        <span className="text-sm text-slate-800">{conversationInfo.user_email}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* User Type & Sentiment */}
                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="bg-white rounded-md p-2 border border-slate-200">
                                                <span className="text-xs font-medium text-slate-500 block">Type</span>
                                                {conversationInfo?.user_type ? (
                                                    <span className={`text-xs font-medium capitalize ${
                                                        conversationInfo.user_type === 'client' ? 'text-blue-600' :
                                                        conversationInfo.user_type === 'lead' ? 'text-green-600' :
                                                        'text-slate-600'
                                                    }`}>
                                                        {conversationInfo.user_type}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400">Unknown</span>
                                                )}
                                            </div>

                                            <div className="bg-white rounded-md p-2 border border-slate-200">
                                                <span className="text-xs font-medium text-slate-500 block">Sentiment</span>
                                                {conversationInfo?.sentiment ? (
                                                    <span className={`text-xs font-medium capitalize ${
                                                        conversationInfo.sentiment === 'positive' ? 'text-green-600' :
                                                        conversationInfo.sentiment === 'negative' ? 'text-red-600' :
                                                        conversationInfo.sentiment === 'neutral' ? 'text-blue-600' :
                                                        'text-slate-600'
                                                    }`}>
                                                        {conversationInfo.sentiment}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400">Unknown</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Intent & Next Step Section */}
                                {(conversationInfo?.intent || conversationInfo?.next_step) && (
                                    <div className="p-4 border-b">
                                        <div className="flex items-start gap-3 mb-3">
                                            <div className="rounded-full bg-purple-50 p-2">
                                                <MessageSquare className="h-4 w-4 text-purple-600" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-medium text-slate-800">Analysis</h4>
                                                <p className="text-xs text-slate-500">Intent and recommendations</p>
                                            </div>
                                        </div>

                                        <div className="space-y-3 pl-11">
                                            {conversationInfo?.intent && (
                                                <div className="bg-purple-50 rounded-md p-3 border border-purple-200">
                                                    <h5 className="text-xs font-medium text-purple-700 mb-1">User Intent</h5>
                                                    <p className="text-sm text-slate-800">{conversationInfo.intent}</p>
                                                </div>
                                            )}

                                            {conversationInfo?.next_step && (
                                                <div className="bg-orange-50 rounded-md p-3 border border-orange-200">
                                                    <h5 className="text-xs font-medium text-orange-700 mb-1">Recommended Next Step</h5>
                                                    <p className="text-sm text-slate-800">{conversationInfo.next_step}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Tags Section */}
                                {conversationInfo?.tags && conversationInfo.tags.length > 0 && (
                                    <div className="p-4 border-b">
                                        <div className="flex items-start gap-3 mb-3">
                                            <div className="rounded-full bg-emerald-50 p-2">
                                                <ClipboardList className="h-4 w-4 text-emerald-600" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-medium text-slate-800">Tags</h4>
                                                <p className="text-xs text-slate-500">{conversationInfo.tags.length} categories</p>
                                            </div>
                                        </div>

                                        <div className="pl-11">
                                            <div className="flex flex-wrap gap-1">
                                                {conversationInfo.tags.map((tag, index) => (
                                                    <span key={index} className="inline-block px-2 py-1 bg-emerald-100 text-emerald-800 text-xs rounded-md font-medium">
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Time Saved Section */}
                                {conversationInfo?.estimated_time_saved && (
                                    <div className="p-4 border-b">
                                        <div className="flex items-start gap-3">
                                            <div className="rounded-full bg-blue-50 p-2">
                                                <Calendar className="h-4 w-4 text-blue-600" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-medium text-slate-800">Time Saved</h4>
                                                <p className="text-lg font-semibold text-blue-600">
                                                    {conversationInfo.estimated_time_saved} minutes
                                                </p>
                                                <p className="text-xs text-slate-500">Estimated automation benefit</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Conversation Summary */}
                                {conversationInfo?.summary && (
                                    <div className="p-4 border-b">
                                        <div className="flex items-start gap-3 mb-3">
                                            <div className={`rounded-full ${colors.summaryIcon} p-2`}>
                                                <MessageSquare className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-medium text-slate-800">AI Summary</h4>
                                                <p className="text-xs text-slate-500">Key conversation points</p>
                                            </div>
                                        </div>
                                        <div className="pl-11">
                                            <div className="bg-slate-50 rounded-md p-3 border border-slate-200">
                                                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                                                    {conversationInfo.summary}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Form Fields Section */}
                                {conversationFormFields.length > 0 && (
                                    <div className="p-4 border-b">
                                        <div className="flex items-start gap-3 mb-3">
                                            <div className={`rounded-full ${colors.formFieldIcon} p-2`}>
                                                <ClipboardList className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-medium text-slate-800">Collected Information</h4>
                                                <p className="text-xs text-slate-500">
                                                    {conversationFormFields.length} fields collected
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-3 pl-11">
                                            {conversationFormFields.map((field) => (
                                                <div key={field.field_id} className="bg-white rounded-md p-3 border border-slate-200 shadow-sm">
                                                    <h5 className="text-xs font-medium text-slate-500 mb-1">{field.title}</h5>
                                                    <p className="text-sm text-slate-800 break-words">{field.value}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Timestamp Information */}
                                <div className="p-4 border-b">
                                    <div className="flex items-start gap-3">
                                        <div className="rounded-full bg-slate-50 p-2">
                                            <Calendar className="h-4 w-4 text-slate-600" />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-medium text-slate-800">Timeline</h4>
                                            <div className="mt-2 space-y-1">
                                                <div>
                                                    <span className="text-xs font-medium text-slate-500">Created: </span>
                                                    <span className="text-xs text-slate-700">
                                                        {format(new Date(conversationInfo?.created_at || new Date()), 'MMM d, yyyy h:mm a')}
                                                    </span>
                                                </div>
                                                {conversationInfo?.updated_at && conversationInfo.updated_at !== conversationInfo.created_at && (
                                                    <div>
                                                        <span className="text-xs font-medium text-slate-500">Updated: </span>
                                                        <span className="text-xs text-slate-700">
                                                            {format(new Date(conversationInfo.updated_at), 'MMM d, yyyy h:mm a')}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Stats section */}
                                <div className="p-4">
                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="bg-slate-50 p-3 rounded-md">
                                            <p className="text-xs text-slate-500 mb-1">Messages</p>
                                            <p className="text-xl font-semibold text-slate-800">{conversationMessages.length}</p>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-md">
                                            <p className="text-xs text-slate-500 mb-1">Form Fields</p>
                                            <p className="text-xl font-semibold text-slate-800">{conversationFormFields.length}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </MainLayout>
    );
};

export default InboxNew; 