
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import MainLayout from "@/components/layout/MainLayout";
import InboxLayout from "@/components/inbox/InboxLayout";
import ConversationList from "@/components/inbox/ConversationList";
import ConversationDetails from "@/components/inbox/ConversationDetails";
import InboxEmptyState from "@/components/inbox/InboxEmptyState";
import { useToast } from "@/hooks/use-toast";

const Inbox = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const conversationId = searchParams.get("id");
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const { toast } = useToast();

  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("agent_chat_history")
        .select(`
          id,
          session_id,
          agent_id,
          message_count,
          started_at,
          last_message_at,
          agents(title, avatar_url)
        `)
        .order("last_message_at", { ascending: false });

      if (error) throw error;

      // Also fetch the last message for each conversation
      for (const conversation of data) {
        const { data: messagesData, error: messagesError } = await supabase
          .from("messages")
          .select("content, role")
          .eq("conversation_id", conversation.session_id)
          .order("created_at", { ascending: false })
          .limit(1);
          
        if (!messagesError && messagesData.length > 0) {
          conversation.last_message = messagesData[0].content;
        } else {
          conversation.last_message = "No messages";
        }
      }

      setConversations(data);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load conversations.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
  };

  const handleFilterChange = (filter) => {
    setFilterStatus(filter);
  };

  const filteredConversations = conversations.filter((conversation) => {
    const matchesSearch = !searchQuery || 
      conversation.last_message?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conversation.agents?.title?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Apply status filter (we could extend this with more statuses)
    if (filterStatus === 'all') return matchesSearch;
    // Add other filter logic as needed

    return matchesSearch;
  });

  const selectConversation = (id) => {
    setSearchParams({ id });
  };

  const closeConversation = () => {
    setSearchParams({});
  };

  return (
    <MainLayout>
      <InboxLayout
        conversationList={
          <ConversationList
            conversations={filteredConversations}
            isLoading={isLoading}
            selectedId={conversationId}
            onSelect={selectConversation}
            onSearch={handleSearch}
            onFilterChange={handleFilterChange}
            searchQuery={searchQuery}
            currentFilter={filterStatus}
          />
        }
        conversationDetails={
          conversationId ? (
            <ConversationDetails 
              conversationId={conversationId} 
              onClose={closeConversation}
            />
          ) : (
            <InboxEmptyState />
          )
        }
      />
    </MainLayout>
  );
};

export default Inbox;
