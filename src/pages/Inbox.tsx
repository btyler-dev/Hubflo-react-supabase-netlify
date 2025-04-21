import { useState, useEffect } from "react";
import MainLayout from "@/components/layout/MainLayout";
import InboxLayout from "@/components/inbox/InboxLayout";
import ConversationList from "@/components/inbox/ConversationList";
import ConversationDetails from "@/components/inbox/ConversationDetails";
import ConversationFormFields from "@/components/inbox/ConversationFormFields";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Tables } from "@/types/database.types";

// Define the conversation type
export type Conversation = {
  id: string;
  agent_id: string;
  agent_name: string;
  last_message: string;
  last_message_at: string;
  user_name: string;
  user_email: string;
  agent_chat_user_id?: string | null;
  form_field_values?: Record<string, string>;
  state: 'open' | 'completed';
  message_count?: number;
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
  const { user } = useAuth();

  const processBatch = async (
    conversations: Array<{
      id: string;
      agent_id: string;
      updated_at: string;
      created_at: string;
      agent_chat_user_id: string | null;
      state: string;
      summary?: string | null;
      user_id?: string | null;
    }>,
    agentMap: Record<string, { agent_name: string }>,
    startIdx: number,
    batchSize: number
  ) => {
    const endIdx = Math.min(startIdx + batchSize, conversations.length);
    console.log(`Processing batch ${startIdx} to ${endIdx - 1}`);

    const batch = await Promise.all(
      conversations.slice(startIdx, endIdx).map(async (conv, index) => {
        const actualIndex = startIdx + index;
        console.log(`Processing conversation ${actualIndex + 1}/${conversations.length}: ${conv.id}`);

        try {
          // Create a timeout promise to handle hanging requests
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error("Request timeout")), 5000);
          });

          // Get user info
          let userName = "Anonymous User";
          let userEmail = "No email provided";

          let userData: AgentChatUser | null = null;
          try {
            if (conv.agent_chat_user_id) {
              const response = await Promise.race([
                supabase
                  .from('agent_chat_users')
                  .select('name, email, is_anonymous')
                  .eq('id', conv.agent_chat_user_id)
                  .single(),
                timeoutPromise
              ]) as SupabaseResponse<AgentChatUser> | null;

              if (response && !response.error && response.data) {
                userData = response.data;
                userName = userData.name || (userData.is_anonymous ? "Anonymous User" : "Guest");
                userEmail = userData.email || "No email provided";
              }
            }
          } catch (error) {
            console.log(`Timeout or error getting user data for conversation ${conv.id}`);
          }

          // Get message count and last message
          let messagesData: MessageData[] | null = null;
          let messageCount = conv['message_count'] || 0;
          let lastMessage = "No messages yet";
          let lastMessageAt = conv.updated_at;

          try {
            // Skip the count query if we already have it
            if (messageCount === 0) {
              // First try to get the message count
              const countResponse = await Promise.race([
                supabase
                  .from('messages')
                  .select('id', { count: 'exact', head: true })
                  .eq('conversation_id', conv.id),
                timeoutPromise
              ]) as SupabaseResponse<null> & { count?: number } | null;

              if (countResponse && !countResponse.error && countResponse.count !== undefined) {
                messageCount = countResponse.count;
                console.log(`Conversation ${conv.id} has ${messageCount} messages`);
              }
            } else {
              console.log(`Using existing count for conversation ${conv.id}: ${messageCount} messages`);
            }

            // Then get the latest message content if there are messages
            if (messageCount > 0) {
              const messageResponse = await Promise.race([
                supabase
                  .from('messages')
                  .select('id, content, created_at')
                  .eq('conversation_id', conv.id)
                  .order('created_at', { ascending: false })
                  .limit(1),
                timeoutPromise
              ]) as SupabaseResponse<MessageData[]> | null;

              if (messageResponse && !messageResponse.error && messageResponse.data && messageResponse.data.length > 0) {
                messagesData = messageResponse.data;
                lastMessage = messagesData[0].content || "No message content";
                lastMessageAt = messagesData[0].created_at;

                // Clean up message content - truncate if too long and remove HTML tags
                if (lastMessage.length > 100) {
                  lastMessage = lastMessage.substring(0, 100) + "...";
                }

                // Simple HTML tag removal for cleaner display
                lastMessage = lastMessage.replace(/<[^>]*>?/gm, '');
              } else {
                // This is a fallback in case we know there are messages but couldn't fetch them
                lastMessage = `${messageCount} messages in conversation`;
              }
            }
          } catch (error) {
            console.log(`Timeout or error getting messages for conversation ${conv.id}`);

            // If we got the count but failed to get content, still show the count
            if (messageCount > 0) {
              lastMessage = `${messageCount} messages in conversation`;
            }
          }

          // Get form field values - skip this for now as it's less important
          const formFieldValues: Record<string, string> = {};

          return {
            id: conv.id,
            agent_id: conv.agent_id,
            agent_name: agentMap[conv.agent_id]?.agent_name || "Unknown Agent",
            last_message: lastMessage,
            last_message_at: lastMessageAt,
            user_name: userName,
            user_email: userEmail,
            agent_chat_user_id: conv.agent_chat_user_id,
            form_field_values: formFieldValues,
            state: conv.state as 'open' | 'completed',
            message_count: messageCount
          };
        } catch (err) {
          console.error(`Error processing conversation ${conv.id}:`, err);
          return {
            id: conv.id,
            agent_id: conv.agent_id,
            agent_name: agentMap[conv.agent_id]?.agent_name || "Unknown Agent",
            last_message: "Error loading message",
            last_message_at: conv.updated_at,
            user_name: "Unknown User",
            user_email: "No email provided",
            agent_chat_user_id: conv.agent_chat_user_id,
            form_field_values: {},
            state: conv.state as 'open' | 'completed',
            message_count: 0
          };
        }
      })
    );

    return batch;
  };

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        setIsLoading(true);

        if (!user?.id) {
          console.log("No user ID available, unable to fetch conversations");
          return;
        }

        console.log("Fetching conversations for user:", user.id);

        // First get user's organization id from profile
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('organization_id')
          .eq('id', user.id)
          .single();

        if (profileError) {
          console.error("Error fetching user profile:", profileError);
          throw profileError;
        }

        if (!profileData?.organization_id) {
          console.log("No organization ID found for user");
          return;
        }

        console.log("Found organization ID:", profileData.organization_id);

        // Get all agents belonging to the organization
        const { data: agentsData, error: agentsError } = await supabase
          .from('agents')
          .select('id, agent_name, title')
          .eq('organization_id', profileData.organization_id);

        if (agentsError) {
          console.error("Error fetching organization agents:", agentsError);
          throw agentsError;
        }

        if (!agentsData || agentsData.length === 0) {
          console.log("No agents found for organization");
          return;
        }

        console.log(`Found ${agentsData.length} agents for organization`);

        // Get agent IDs
        const agentIds = agentsData.map(agent => agent.id);

        // Fetch conversations for all organization agents
        const { data: conversationsData, error } = await supabase
          .from('conversations')
          .select(`
            id,
            agent_id,
            updated_at,
            created_at,
            agent_chat_user_id,
            state,
            summary
          `)
          .order('updated_at', { ascending: false })
          .in('agent_id', agentIds);

        if (error) {
          console.error("Error fetching conversations:", error);
          throw error;
        }

        console.log("Retrieved conversations:", conversationsData?.length || 0);

        // Fetch message counts for each conversation
        if (conversationsData && conversationsData.length > 0) {
          // Split into batches to avoid query string size limits
          const BATCH_SIZE = 20;
          const conversationIds = conversationsData.map(conv => conv.id);
          const batches = [];

          for (let i = 0; i < conversationIds.length; i += BATCH_SIZE) {
            batches.push(conversationIds.slice(i, i + BATCH_SIZE));
          }

          console.log(`Fetching message counts in ${batches.length} batches`);

          try {
            // Create a map to store message counts
            const messageCountMap: Record<string, number> = {};

            // Process all batches
            for (const batchIds of batches) {
              const { data: messageData, error: countError } = await supabase
                .from('messages')
                .select('conversation_id, id')
                .in('conversation_id', batchIds);

              if (countError) {
                console.error("Error fetching message counts:", countError);
                continue;
              }

              if (messageData) {
                // Group by conversation_id and count
                messageData.forEach(msg => {
                  if (!messageCountMap[msg.conversation_id]) {
                    messageCountMap[msg.conversation_id] = 0;
                  }
                  messageCountMap[msg.conversation_id]++;
                });
              }
            }

            // Attach the message count to each conversation
            conversationsData.forEach(conv => {
              // TypeScript ignores the error when we use object indexing
              conv['message_count'] = messageCountMap[conv.id] || 0;
            });

            console.log("Message counts attached to conversations");
          } catch (countErr) {
            console.error("Failed to fetch message counts:", countErr);
          }
        }

        if (conversationsData && conversationsData.length > 0) {
          // Map agents for easy lookup
          const agentMap = agentsData.reduce((map, agent) => {
            map[agent.id] = {
              agent_name: agent.agent_name || agent.title || "Unknown Agent"
            };
            return map;
          }, {} as Record<string, { agent_name: string }>);

          console.log("Starting to process conversations");
          try {
            // Process conversations in smaller batches to avoid overwhelming the browser
            const BATCH_SIZE = 10;
            const totalConversations = conversationsData.length;
            let processedConversations: Conversation[] = [];

            // Process first batch immediately
            setLoadingProgress(`Loading conversations (1-${Math.min(BATCH_SIZE, totalConversations)}/${totalConversations})`);
            const firstBatch = await processBatch(conversationsData, agentMap, 0, BATCH_SIZE);
            processedConversations = [...firstBatch];

            // Update state with first batch so we show something to the user quickly
            console.log(`Setting state with first batch: ${firstBatch.length} conversations`);
            setConversations(firstBatch);

            // Process remaining batches
            if (totalConversations > BATCH_SIZE) {
              for (let i = BATCH_SIZE; i < totalConversations; i += BATCH_SIZE) {
                const batchEnd = Math.min(i + BATCH_SIZE, totalConversations);
                setLoadingProgress(`Loading conversations (${i + 1}-${batchEnd}/${totalConversations})`);
                const nextBatch = await processBatch(conversationsData, agentMap, i, BATCH_SIZE);
                processedConversations = [...processedConversations, ...nextBatch];

                // Update state with all processed conversations so far
                console.log(`Setting state with ${processedConversations.length}/${totalConversations} conversations`);
                setConversations(processedConversations);
              }
            }

            console.log("All conversations processed:", processedConversations.length);
            setLoadingProgress(null);
          } catch (processError) {
            console.error("Error in batch processing:", processError);
            // If we have some conversations, still show them
            if (conversations.length === 0) {
              setConversations([]);
            }
          }
        } else {
          console.log("No conversations found, setting empty array");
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
      }
    };

    if (user?.id) {
      fetchConversations();
    } else {
      setIsLoading(false);
    }
  }, [user, toast]);

  // Filter conversations based on search term
  const filteredConversations = conversations.filter(
    (conv) =>
      conv.agent_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.last_message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      Object.values(conv.form_field_values || {}).some(value =>
        typeof value === 'string' && value.toLowerCase().includes(searchTerm.toLowerCase())
      )
  );

  console.log("Number of conversations after filtering:", filteredConversations.length);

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

  return (
    <MainLayout>
      <div className="h-full w-full overflow-hidden">
        <InboxLayout
          conversationList={
            isLoading ? (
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
            )
          }
          conversationDetails={
            <ConversationDetails conversation={selectedConversation} />
          }
          formFields={
            <ConversationFormFields conversation={selectedConversation} />
          }
        />
      </div>
    </MainLayout>
  );
};

export default Inbox;
