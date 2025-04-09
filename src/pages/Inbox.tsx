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
import { useConversationAutoClose } from "@/hooks/chat/useConversationAutoClose";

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
};

const Inbox = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();
  const [autoCloseEnabled, setAutoCloseEnabled] = useState(true);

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
          .select('id')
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
            agent_chat_user_id,
            state,
            agents (
              id,
              agent_name,
              title
            ),
            agent_chat_users (
              id,
              name,
              email,
              is_anonymous
            ),
            messages (
              id,
              content,
              role,
              created_at
            )
          `)
          .order('updated_at', { ascending: false })
          .in('agent_id', agentIds);
          
        if (error) {
          console.error("Error fetching conversations:", error);
          throw error;
        }
        
        console.log("Retrieved conversations:", conversationsData?.length || 0);
        
        if (conversationsData) {
          // Format the data to match our conversation type
          const formattedConversations: Conversation[] = conversationsData.map(conv => {
            // Ensure we have a messages array (defensive programming)
            const messages = Array.isArray(conv.messages) ? conv.messages : [];
            
            // Sort messages by created_at in descending order to get the latest message
            const sortedMessages = [...messages].sort((a, b) => 
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            
            // Get the latest message content
            const lastMessage = sortedMessages.length > 0 ? sortedMessages[0].content : "No messages yet";
            
            // Get user name from agent_chat_user or fallback to user profile
            let userName = "Anonymous User";
            let userEmail = "No email provided";
            
            // If this conversation is linked to an agent_chat_user, use that information
            if (conv.agent_chat_user_id && conv.agent_chat_users) {
              userName = conv.agent_chat_users.name || (conv.agent_chat_users.is_anonymous ? "Anonymous User" : "Guest");
              userEmail = conv.agent_chat_users.email || "No email provided";
            }
            
            return {
              id: conv.id,
              agent_id: conv.agent_id,
              agent_name: conv.agents?.agent_name || conv.agents?.title || "Unknown Agent",
              last_message: lastMessage,
              last_message_at: conv.updated_at,
              user_name: userName,
              user_email: userEmail,
              agent_chat_user_id: conv.agent_chat_user_id,
              form_field_values: {},
              state: conv.state as 'open' | 'completed' || 'open' // Default to 'open' if state is not provided
            };
          });
          
          console.log("Formatted conversations:", formattedConversations.length);

          // Fetch form field values for all conversations
          const conversationIds = formattedConversations.map(conv => conv.id);
          if (conversationIds.length > 0) {
            const { data: formFieldValues, error: formFieldsError } = await supabase
              .from('conversation_field_values')
              .select(`
                conversation_id,
                field_id,
                value,
                form_fields (
                  field_key,
                  title
                )
              `)
              .in('conversation_id', conversationIds);
              
            if (formFieldsError) {
              console.error("Error fetching form field values:", formFieldsError);
            } else if (formFieldValues) {
              // Map form field values to conversations
              formattedConversations.forEach(conv => {
                const fieldsForConversation = formFieldValues.filter(f => f.conversation_id === conv.id);
                
                if (fieldsForConversation.length > 0) {
                  conv.form_field_values = {};
                  
                  fieldsForConversation.forEach(field => {
                    const key = field.form_fields?.field_key || field.field_id;
                    if (conv.form_field_values) {
                      conv.form_field_values[key] = field.value || '';
                    }
                  });
                }
              });
            }
          }
          
          setConversations(formattedConversations);
        }
      } catch (error: any) {
        console.error("Error fetching conversations:", error);
        toast({
          variant: "destructive",
          title: "Failed to load conversations",
          description: error.message || "An unexpected error occurred"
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
  
  useConversationAutoClose(
    selectedConversation?.id || null, 
    autoCloseEnabled && selectedConversation?.state === 'open'
  );

  // Filter conversations based on search term
  const filteredConversations = conversations.filter(
    (conv) =>
      conv.agent_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.last_message.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
            const updatedConversation = payload.new as any;
            
            // Update conversation in the list
            setConversations(prev => 
              prev.map(conv => 
                conv.id === updatedConversation.id
                  ? { ...conv, state: updatedConversation.state }
                  : conv
              )
            );
            
            // Update selected conversation if it's the one that changed
            if (selectedConversation?.id === updatedConversation.id) {
              setSelectedConversation(prev => prev ? { ...prev, state: updatedConversation.state } : null);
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
              <div className="flex justify-center items-center h-full">
                <Spinner size="lg" />
              </div>
            ) : (
              <ConversationList
                conversations={filteredConversations}
                selectedId={selectedConversation?.id}
                onSelect={setSelectedConversation}
                onSearch={setSearchTerm}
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
