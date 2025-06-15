import { useState, useEffect, useRef, useMemo } from "react";
import { MessageSquare, Search, Info, User, Calendar, ClipboardList, ChevronDown, Filter, Mail, ArrowRight, Tag, Clock, FileText, AlertTriangle, Phone, Bot } from "lucide-react";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';
import { inboxService } from "@/services/inboxService";
import { useAuth } from "@/contexts/AuthContext";
import { Tables } from "@/types/database.types";
import { ConversationStatus, defaultVisibleStatuses } from "@/types/conversation";
import { StatusFilter } from "@/components/ui/status-filter";
import { StatusDropdown } from "@/components/ui/status-dropdown";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { TooltipProvider } from "@/components/ui/tooltip";
import MainLayout from "@/components/layout/MainLayout";
import PageHeader from "@/components/layout/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { removeSourcesFooter } from "@/utils/messageFilters";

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
    selectedConversation: "border-l-2 border-blue-500 bg-blue-50",
    conversationHover: "hover:bg-slate-50",
    messageCount: "bg-indigo-100 text-indigo-700"
};

// Extended conversation type with all analytics fields
export type Conversation = Partial<Tables<"conversations">> & {
    agent_name?: string;
    avatar_url?: string | null;
    user_name?: string;
    user_email?: string | null;
    user_phone?: string | null;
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
    status?: ConversationStatus | null; // Add status field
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
  field_type?: string;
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
        phone?: string;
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

    // For agent messages, filter out source references
    const displayContent = removeSourcesFooter(content);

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
                <ReactMarkdown
                    components={{
                        a: ({ node, ...props }) => (
                            <a {...props} target="_blank" rel="noopener noreferrer" />
                        ),
                    }}
                >
                    {displayContent}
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
    const [inboxType, setInboxType] = useState<"chats" | "calls">("chats");
    const [agents, setAgents] = useState<Array<{id: string; agent_name: string; title?: string}>>([]);
    const [selectedAgentId, setSelectedAgentId] = useState<string>("all");
    const [loadingAgents, setLoadingAgents] = useState(false);
    const [userTypeFilter, setUserTypeFilter] = useState<"all" | "leads" | "clients">("all");
    const [sentimentFilter, setSentimentFilter] = useState<string>("all");
    const [showHighPriority, setShowHighPriority] = useState(false);
    const [statusFilter, setStatusFilter] = useState<ConversationStatus[]>(defaultVisibleStatuses);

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
                        user_name: conv.user_name || "User",
                        user_email: conv.user_email || null,
                        // Cast priority to the correct type
                        priority: conv.priority as "low" | "medium" | "high" | "urgent" | null
                    } as Conversation));

                    setConversations(typedConversations);

                    // Save to cache
                    saveConversationsToCache(typedConversations);
                } else {
                    setConversations([]);
                }
            } catch (error: unknown) {
                const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred";
                console.error("Error fetching conversations:", error);
                
                // Don't show error toast if it's just that there are no agents (which is normal)
                if (errorMessage.includes("Could not fetch agents for organization")) {
                    console.log("No agents found - this is normal for new organizations");
                } else {
                    toast({
                        variant: "destructive",
                        title: "Failed to load conversations",
                        description: errorMessage
                    });
                }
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
                status: conversationData.status as ConversationStatus || 'open',
                created_at: conversationData.created_at || new Date().toISOString(),
                // Get agent information
                agent_name: data.agentInfo?.agent_name || "Agent",
                avatar_url: data.agentInfo?.avatar_url,
                title: data.agentInfo?.title || "",
                // Get user information
                user_name: data.userInfo?.name || conversationData.user_id || "User",
                user_email: data.userInfo?.email,
                user_phone: data.userInfo?.phone || null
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

    // Filter conversations based on search term, agent filter, and new filters
    const filteredConversations = useMemo(() => {
        return conversations
            // First filter out anonymous conversations (those without an agent_chat_user_id)
            .filter(conv => conv.agent_chat_user_id && conv.agent_chat_user_id.trim() !== '')
            // Then filter by agent if selected
            .filter(conv => selectedAgentId === 'all' || conv.agent_id === selectedAgentId)
            // Filter by user type
            .filter(conv => {
                if (userTypeFilter === "leads") {
                    return conv.user_type === "lead";
                } else if (userTypeFilter === "clients") {
                    return conv.user_type === "client";
                }
                return true; // "all"
            })
            // Filter by sentiment
            .filter(conv => {
                if (sentimentFilter !== "all") {
                    return conv.sentiment === sentimentFilter;
                }
                return true;
            })
            // Filter by high priority
            .filter(conv => {
                if (showHighPriority) {
                    return conv.priority === "urgent" || conv.priority === "high";
                }
                return true;
            })
            // Filter by status
            .filter(conv => {
                const convStatus = conv.status || 'open'; // Default to 'open' if no status
                return statusFilter.includes(convStatus as ConversationStatus);
            })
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
    }, [conversations, selectedAgentId, userTypeFilter, sentimentFilter, showHighPriority, searchTerm, statusFilter]);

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
    }, [conversations.length, selectedConversationId]);

    // Force refresh on mount to get updated data
    useEffect(() => {
        setForceRefresh(true);
    }, []);

    return (
        <TooltipProvider>
            <MainLayout>
                {/* Fixed PageHeader with Tabs */}
                <div className="border-b bg-white">
                    <div className="px-6 py-4">
                        <div className="flex items-center gap-4">
                            <h1 className="text-2xl font-semibold">Inbox</h1>
                            <Tabs value={inboxType} onValueChange={(value) => setInboxType(value as "chats" | "calls")} className="ml-4">
                                <TabsList className="bg-gray-100">
                                    <TabsTrigger value="chats" className="text-sm flex items-center gap-2">
                                        <MessageSquare className="h-4 w-4" />
                                        Chats
                                    </TabsTrigger>
                                    <TabsTrigger value="calls" className="text-sm flex items-center gap-2">
                                        <Phone className="h-4 w-4" />
                                        Calls
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs>
                        </div>
                    </div>
                </div>
            
            {/* Scrollable content area */}
            <div className="flex flex-col flex-1 overflow-hidden">
                {/* Fixed Filter Row */}
                <div className="flex-shrink-0 bg-white border-b">
                    <div className="px-6 py-4">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            {/* Filters and Search - Left side on desktop, stacked on mobile */}
                            <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-4">
                                {/* Search */}
                                <div className="relative w-full sm:w-64">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                    <Input
                                        placeholder="Search conversations..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10 w-full bg-white border-gray-300"
                                    />
                                </div>

                                {/* Agent Filter */}
                                <div className="flex items-center gap-2">
                                    <Filter className="h-4 w-4 text-gray-500" />
                                    <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
                                        <SelectTrigger className="w-[140px] bg-white border-gray-300">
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

                                {/* User Type Tabs */}
                                <Tabs value={userTypeFilter} onValueChange={(value) => setUserTypeFilter(value as "all" | "leads" | "clients")}>
                                    <TabsList className="bg-gray-100">
                                        <TabsTrigger value="all" className="text-sm">All</TabsTrigger>
                                        <TabsTrigger value="leads" className="text-sm">Leads</TabsTrigger>
                                        <TabsTrigger value="clients" className="text-sm">Clients</TabsTrigger>
                                    </TabsList>
                                </Tabs>

                                {/* Status Filter */}
                                <StatusFilter
                                    selectedStatuses={statusFilter}
                                    onStatusChange={setStatusFilter}
                                />

                                {/* High Priority Filter */}
                                <Button
                                    variant={showHighPriority ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setShowHighPriority(!showHighPriority)}
                                    className="flex items-center gap-2 border-gray-300 whitespace-nowrap"
                                >
                                    <AlertTriangle className="h-4 w-4" />
                                    <span className="hidden sm:inline">High Priority</span>
                                    <span className="sm:hidden">Priority</span>
                                </Button>

                                {/* Sentiment Filter */}
                                <div className="flex items-center gap-2">
                                    <Select value={sentimentFilter} onValueChange={setSentimentFilter}>
                                        <SelectTrigger className="w-[140px] bg-white border-gray-300">
                                            <SelectValue placeholder="Sentiment" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Sentiment</SelectItem>
                                            <SelectItem value="positive">Positive</SelectItem>
                                            <SelectItem value="neutral">Neutral</SelectItem>
                                            <SelectItem value="negative">Negative</SelectItem>
                                            <SelectItem value="unknown">Unknown</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Results Count - Right side on desktop, below on mobile */}
                            <div className="flex items-center justify-end lg:justify-start">
                                <p className="text-sm text-gray-600">
                                    {filteredConversations.length} conversations
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main content area with proper flex structure */}
                {inboxType === "calls" ? (
                    <div className="flex-1 flex items-center justify-center p-6">
                        <div className="text-center">
                            <Phone className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                            <h3 className="text-xl font-semibold mb-2">Voice Agents coming soon</h3>
                            <p className="text-muted-foreground mb-6 max-w-md">
                                Soon you'll be able to create agents to handle phone calls from your leads and clients.
                            </p>
                        </div>
                    </div>
                ) : (
                <div className="flex flex-1 overflow-hidden">
                    {/* Left column - Conversation list (25% on desktop, full width on mobile if no conversation selected) */}
                    <div className={`${
                        selectedConversationId 
                            ? 'hidden md:flex md:w-1/4' 
                            : 'w-full md:w-1/4'
                    } border-r flex-col bg-white`}>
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
                                <div className="flex flex-col h-full">
                                    {/* Conversation list */}
                                    <div className="flex-1 overflow-auto divide-y divide-slate-200">
                                        {filteredConversations.map((conversation) => (
                                            <div
                                                key={conversation.id}
                                                className={`p-4 ${colors.conversationHover} cursor-pointer transition-colors ${selectedConversationId === conversation.id ? colors.selectedConversation : ""
                                                    }`}
                                                onClick={() => handleSessionClick(conversation.id)}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <StatusIndicator status={conversation.status} size="md" />
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex justify-between items-center">
                                                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                                                <span className="text-[14px] font-semibold truncate text-slate-800">
                                                                    {conversation.user_name || conversation.user_id || "Anonymous User"}
                                                                </span>
                                                                {/* Priority dot for high/urgent conversations */}
                                                                {(conversation.priority === 'high' || conversation.priority === 'urgent') && (
                                                                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                                                        conversation.priority === 'urgent' 
                                                                            ? 'bg-red-500' 
                                                                            : 'bg-orange-500'
                                                                    }`} />
                                                                )}
                                                            </div>
                                                            <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                                                {format(new Date(conversation.created_at), 'MMM d, h:mm a')}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="pl-11">
                                                    {/* Show conversation intent or fallback message */}
                                                    <div className="text-[12px] text-gray-500 line-clamp-2 mb-1">
                                                        {conversation.intent || "No conversation intent"}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Middle column - Chat messages (45% on desktop, full width on mobile when conversation selected) */}
                    <div className={`${
                        selectedConversationId 
                            ? 'w-full md:w-[45%]' 
                            : 'hidden md:flex md:w-[45%]'
                    } flex-col bg-white relative`}>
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
                                {/* Conversation header with back button on mobile */}
                                <div className="p-4 border-b bg-white flex items-center justify-between flex-shrink-0">
                                    <div className="flex items-center gap-3">
                                        {/* Back button for mobile */}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setSelectedConversationId(null)}
                                            className="md:hidden p-2"
                                        >
                                            <ArrowRight className="h-4 w-4 rotate-180" />
                                        </Button>
                                        
                                        <div>
                                            <div className="flex items-center">
                                                <h3 className="text-xl font-bold mb-1 text-slate-900">
                                                    {conversationInfo?.user_name || "User"}
                                                </h3>
                                            </div>
                                            <div className="text-xs text-slate-500 flex items-center gap-4">
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="h-3 w-3" />
                                                    {format(new Date(conversationInfo?.created_at || new Date()), 'MMM d, yyyy')}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Bot className="h-3 w-3" />
                                                    {conversationInfo?.agent_name || "Agent"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {/* Status Dropdown */}
                                        {conversationInfo?.id && (
                                            <StatusDropdown
                                                conversationId={conversationInfo.id}
                                                currentStatus={conversationInfo.status}
                                                onStatusChange={(newStatus) => {
                                                    // Update local state
                                                    setConversationInfo(prev => prev ? { ...prev, status: newStatus } : null);
                                                    // Update conversations list
                                                    setConversations(prev => prev.map(conv => 
                                                        conv.id === conversationInfo.id 
                                                            ? { ...conv, status: newStatus }
                                                            : conv
                                                    ));
                                                }}
                                                size="sm"
                                            />
                                        )}
                                        
                                        {/* Only show state if conversation is not completed */}
                                        {conversationInfo?.state !== 'completed' && (
                                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium capitalize bg-amber-100 text-amber-800">
                                                in progress
                                            </span>
                                        )}
                                        
                                        {/* Details toggle for mobile */}
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="md:hidden"
                                            onClick={() => {
                                                // Toggle details panel on mobile - you can implement this state
                                            }}
                                        >
                                            <Info className="h-4 w-4" />
                                        </Button>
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

                    {/* Right column - Details (30% on desktop, hidden on mobile) */}
                    <div className={`${
                        selectedConversationId 
                            ? 'hidden lg:flex lg:w-[30%]' 
                            : 'hidden lg:flex lg:w-[30%]'
                    } flex-col border-l bg-white`}>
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
                                <div className="flex-1 overflow-auto min-h-0">
                                    {/* User Info Section */}
                                    <div className="p-6 border-b">
                                        {/* User Name */}
                                        <h2 className="text-[16px] font-semibold text-slate-900 mb-3">
                                            {conversationInfo?.user_name || conversationInfo?.user_id || "Anonymous User"}
                                        </h2>
                                        
                                        {/* Contact Details */}
                                        <div className="space-y-2 mb-4">
                                            {/* Email */}
                                            <div className="flex items-center gap-2">
                                                <Mail className="h-4 w-4 text-slate-500" />
                                                <span className="text-sm text-slate-800">
                                                    {conversationInfo?.user_email || <span className="text-gray-400">Not provided</span>}
                                                </span>
                                            </div>
                                            
                                            {/* Phone */}
                                            <div className="flex items-center gap-2">
                                                <Phone className="h-4 w-4 text-slate-500" />
                                                <span className="text-sm text-slate-800">
                                                    {conversationInfo?.user_phone || <span className="text-gray-400">Not provided</span>}
                                                </span>
                                            </div>
                                        </div>

                                        {/* User Type Tag */}
                                        {conversationInfo?.user_type && (
                                            <div className="mb-4">
                                                <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium capitalize ${
                                                    conversationInfo.user_type === 'client' ? 'bg-blue-100 text-blue-800' :
                                                    conversationInfo.user_type === 'lead' ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-slate-100 text-slate-800'
                                                }`}>
                                                    {conversationInfo.user_type}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Conversation Insights Section */}
                                    <div className="p-6 border-b">
                                        <h3 className="text-sm font-semibold text-slate-900 mb-4">Conversation Insights</h3>
                                        
                                        <div className="space-y-4">
                                            {/* Priority */}
                                            {conversationInfo?.priority && (
                                                <div>
                                                    <p className="text-xs text-slate-500 mb-1">Priority</p>
                                                    <span className={`inline-block px-2 py-1 rounded-md text-xs font-medium capitalize ${
                                                        conversationInfo.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                                                        conversationInfo.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                                                        conversationInfo.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                                        conversationInfo.priority === 'low' ? 'bg-green-100 text-green-800' :
                                                        'bg-gray-100 text-gray-800'
                                                    }`}>
                                                        {conversationInfo.priority}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Sentiment */}
                                            {conversationInfo?.sentiment && conversationInfo.sentiment !== 'unknown' && (
                                                <div>
                                                    <p className="text-xs text-slate-500 mb-1">Sentiment</p>
                                                    <span className={`inline-block px-2 py-1 rounded-md text-xs font-medium capitalize ${
                                                        conversationInfo.sentiment === 'positive' ? 'bg-green-100 text-green-800' :
                                                        conversationInfo.sentiment === 'negative' ? 'bg-red-100 text-red-800' :
                                                        conversationInfo.sentiment === 'neutral' ? 'bg-blue-100 text-blue-800' :
                                                        'bg-gray-100 text-gray-800'
                                                    }`}>
                                                        {conversationInfo.sentiment}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Intent */}
                                            {conversationInfo?.intent && (
                                                <div>
                                                    <p className="text-xs text-slate-500 mb-1">Intent</p>
                                                    <p className="text-sm text-slate-800">{conversationInfo.intent}</p>
                                                </div>
                                            )}

                                            {/* Next Steps */}
                                            {conversationInfo?.next_step && (
                                                <div>
                                                    <p className="text-xs text-slate-500 mb-1">Next Steps</p>
                                                    <p className="text-sm text-slate-800">{conversationInfo.next_step}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Conversation Summary Section */}
                                    {conversationInfo?.summary && (
                                        <div className="p-6 border-b">
                                            <h3 className="text-sm font-semibold text-slate-900 mb-3">Conversation Summary</h3>
                                            <p className="text-sm text-slate-700 leading-relaxed">
                                                {conversationInfo.summary}
                                            </p>
                                        </div>
                                    )}

                                    {/* Tags Section */}
                                    {conversationInfo?.tags && conversationInfo.tags.length > 0 && (
                                        <div className="p-6 border-b">
                                            <h3 className="text-sm font-semibold text-slate-900 mb-3">Tags</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {conversationInfo.tags.map((tag, index) => (
                                                    <span key={index} className="inline-block px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-md font-medium border-0">
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Form Fields Section */}
                                    {conversationFormFields.length > 0 && (
                                        <div className="p-6 border-b">
                                            {/* Pre-Session Fields */}
                                            {conversationFormFields.some(field => field.field_type === 'pre-session') && (
                                                <div className="mb-6">
                                                    <h3 className="text-sm font-semibold text-slate-900 mb-3">Pre-Chat Information</h3>
                                                    <div className="space-y-3">
                                                        {conversationFormFields
                                                            .filter(field => field.field_type === 'pre-session')
                                                            .map((field) => (
                                                                <div key={field.field_id} className="bg-blue-50 rounded-md p-3 border border-blue-100">
                                                                    <h4 className="text-xs font-medium text-blue-700 mb-1">{field.title}</h4>
                                                                    <p className="text-sm text-slate-800 break-words">{field.value}</p>
                                                                </div>
                                                            ))}
                                                    </div>
                                                </div>
                                            )}
                                            
                                            {/* In-Conversation Fields */}
                                            {conversationFormFields.some(field => field.field_type === 'in_conversation' || !field.field_type) && (
                                                <div className="mb-6">
                                                    <h3 className="text-sm font-semibold text-slate-900 mb-3">Conversation Fields</h3>
                                                    <div className="space-y-3">
                                                        {conversationFormFields
                                                            .filter(field => field.field_type === 'in_conversation' || !field.field_type)
                                                            .map((field) => (
                                                                <div key={field.field_id} className="bg-slate-50 rounded-md p-3">
                                                                    <h4 className="text-xs font-medium text-slate-600 mb-1">{field.title}</h4>
                                                                    <p className="text-sm text-slate-800 break-words">{field.value}</p>
                                                                </div>
                                                            ))}
                                                    </div>
                                                </div>
                                            )}
                                            
                                            {/* Post-Conversation Fields */}
                                            {conversationFormFields.some(field => field.field_type === 'post_conversation') && (
                                                <div>
                                                    <h3 className="text-sm font-semibold text-slate-900 mb-3">Extracted Information</h3>
                                                    <div className="space-y-3">
                                                        {conversationFormFields
                                                            .filter(field => field.field_type === 'post_conversation')
                                                            .map((field) => (
                                                                <div key={field.field_id} className="bg-purple-50 rounded-md p-3 border border-purple-100">
                                                                    <h4 className="text-xs font-medium text-purple-700 mb-1">{field.title}</h4>
                                                                    <p className="text-sm text-slate-800 break-words">{field.value}</p>
                                                                </div>
                                                            ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Messages Count & Time Saved Section */}
                                    <div className="p-6">
                                        <div className="grid grid-cols-2 gap-4">
                                            {/* Messages Count */}
                                            <div className="text-center">
                                                <div className="flex items-center justify-center gap-1 mb-1">
                                                    <MessageSquare className="h-4 w-4 text-slate-500" />
                                                    <p className="text-xs text-slate-500">Messages</p>
                                                </div>
                                                <p className="text-lg font-semibold text-slate-800">{conversationMessages.length}</p>
                                            </div>
                                            
                                            {/* Time Saved */}
                                            <div className="text-center">
                                                <div className="flex items-center justify-center gap-1 mb-1">
                                                    <Clock className="h-4 w-4 text-slate-500" />
                                                    <p className="text-xs text-slate-500">Time Saved</p>
                                                </div>
                                                <p className="text-lg font-semibold text-blue-600">
                                                    {conversationInfo?.estimated_time_saved ? `${conversationInfo.estimated_time_saved}m` : '0m'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                )}
            </div>
        </MainLayout>
        </TooltipProvider>
    );
};

export default InboxNew; 