import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import ConversationList from "@/components/inbox/ConversationList";
import ConversationDetails from "@/components/inbox/ConversationDetails";
import ConversationFormFields from "@/components/inbox/ConversationFormFields";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Tables } from "@/types/database.types";
import { inboxService } from "@/services/inboxService";
import { redirectService } from "@/services/redirectService";
import PageHeader from "@/components/layout/PageHeader";
import { cn } from "@/lib/utils";

// Define the conversation type with extended properties from the database type
export type Conversation = Partial<Tables<"conversations">> & {
  id: string;
  agent_id: string;
  agent_name: string;
  last_message: string;
  last_message_at: string;
  user_name: string;
  user_email: string;
  user_phone?: string | null;
  agent_chat_user_id?: string | null;
  form_field_values?: Record<string, string>;
  state: 'open' | 'completed';
  message_count?: number;
  is_anonymous?: boolean;
  event_scheduled?: boolean;
};

// Define types for the database responses
type AgentChatUser = {
  name: string | null;
  email: string | null;
  is_anonymous: boolean | null;
};

type MessageData = {
  id: string;
  content: string;
  created_at: string;
};

type SupabaseResponse<T> = {
  data: T | null;
  error: Error | null;
};

const Inbox = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState<string | null>(null);
  const { toast } = useToast();
  const { user, userProfile, organization, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Check if user should be redirected based on their state
  useEffect(() => {
    let isCancelled = false;
    
    const checkRedirect = async () => {
      if (authLoading || !user || isCancelled) return;

      try {
        const { path, reason } = await redirectService.getPostAuthRedirect(
          user,
          organization,
          false // not a new user
        );

        // Prevent navigation if component was unmounted during async operation
        if (isCancelled) return;

        // If redirect service says user should go somewhere else, redirect them
        // Only navigate if we're not already on the target path
        if (path !== "/" && location.pathname !== path) {
          console.log(`[Inbox] Redirecting user: ${reason}`);
          navigate(path, { replace: true });
        }
      } catch (error) {
        console.error("[Inbox] Error checking redirect:", error);
        // Don't show error toast for cancelled operations
        if (!isCancelled) {
          console.warn("[Inbox] Redirect check failed, user will remain on current page");
        }
      }
    };

    checkRedirect();
    
    // Cleanup function to prevent state updates after unmount
    return () => {
      isCancelled = true;
    };
  }, [user, organization, authLoading, navigate, location.pathname]);

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        setIsLoading(true);
        setLoadingProgress("Loading inbox conversations...");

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
        setConversations(conversationsData || []);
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
        setLoadingProgress(null);
      }
    };

    if (user?.id) {
      fetchConversations();
    } else {
      setIsLoading(false);
    }
  }, [user, toast]);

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
            setConversations(prev =>
              prev.map(conv =>
                conv.id === updatedConversation.id
                  ? { ...conv, state: updatedConversation.state as 'open' | 'completed' }
                  : conv
              )
            );

            // Update selected conversation if it's the one that changed
            if (selectedConversation?.id === updatedConversation.id) {
              setSelectedConversation(prev => prev ? { ...prev, state: updatedConversation.state as 'open' | 'completed' } : null);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversations.length, selectedConversation?.id]);

  // Filter conversations based on search term
  const filteredConversations = inboxService.filterConversations(conversations, searchTerm);

  console.log("Number of conversations after filtering:", filteredConversations.length);

  // Show loading while checking auth state
  if (authLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="h-full w-full overflow-hidden flex flex-col">
        <PageHeader title="Inbox" />
        
        {/* Main three-column layout - adjusted flex-1 and added overflow-hidden */}
        <div className={cn("flex flex-1 overflow-hidden")}>
          {/* Sidebar with conversations */}
          <div className="w-80 flex-shrink-0 border-r bg-white overflow-y-auto">
            {isLoading ? (
              <div className="flex flex-col justify-center items-center h-full">
                <Spinner size="lg" />
                {loadingProgress && (
                  <p className="mt-4 text-sm text-gray-500">{loadingProgress}</p>
                )}
              </div>
            ) : (
              <ConversationList
                conversations={filteredConversations}
                selectedId={selectedConversation?.id}
                onSelect={(conv) => {
                  console.log("Selected conversation:", conv?.id);
                  setSelectedConversation(conv);
                }}
                onSearch={(term) => {
                  console.log("Search term changed:", term);
                  setSearchTerm(term);
                }}
                isLoading={isLoading}
              />
            )}
          </div>

          {/* Main content area - adjusted structure */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Chat area - adjusted to fill remaining space */}
            <div className="flex-1 overflow-y-auto bg-white">
              <ConversationDetails conversation={selectedConversation} />
            </div>
          </div>

          {/* Form fields panel - kept as is */}
          <div className="w-72 flex-shrink-0 border-l bg-white overflow-y-auto">
            <ConversationFormFields conversation={selectedConversation} />
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Inbox;
