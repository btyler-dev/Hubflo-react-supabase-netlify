import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

export type ConversationSummary = {
  id: string;
  created_at: string;
  updated_at: string;
  state: string;
  summary: string | null;
  user_id: string | null;
  agent_chat_user_id: string | null;
  message_count?: number;
  form_fields?: Record<string, string>; // Form field values
};

export function useAgentConversations(agentId: string | undefined) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [count, setCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!agentId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // First get the count for the badge
        const { count: conversationCount, error: countError } = await supabase
          .from("conversations")
          .select("*", { count: "exact", head: true })
          .eq("agent_id", agentId);

        if (countError) throw countError;
        setCount(conversationCount || 0);

        // Then get conversation list if needed
        const { data, error: listError } = await supabase
          .from("conversations")
          .select(
            `
            id, 
            created_at, 
            updated_at,
            state,
            summary,
            user_id,
            agent_chat_user_id
          `
          )
          .eq("agent_id", agentId)
          .order("updated_at", { ascending: false })
          .limit(20);

        if (listError) throw listError;

        console.log(
          `[DEBUG] Fetched ${
            data?.length || 0
          } conversations for agent ${agentId}`
        );

        // Get message counts and form fields for each conversation
        const conversationsWithData = await Promise.all(
          (data || []).map(async (conv) => {
            try {
              // Get message count using a more reliable query
              const messagesResponse = await supabase
                .from("messages")
                .select("id")
                .eq("conversation_id", conv.id);

              const messagesCount = messagesResponse.data?.length || 0;
              console.log(
                `[DEBUG] Conversation ${conv.id} has ${messagesCount} messages`
              );

              // Get form field values
              const { data: fieldValues, error: fieldError } = await supabase
                .from("conversation_field_values")
                .select(
                  `
                  id,
                  value,
                  field_id,
                  form_fields(title)
                `
                )
                .eq("conversation_id", conv.id);

              const fieldCount = fieldValues?.length || 0;
              console.log(
                `[DEBUG] Conversation ${conv.id} has ${fieldCount} form fields`
              );

              // Format field values as a record for easy display
              const formFields: Record<string, string> = {};
              if (!fieldError && fieldValues && fieldValues.length > 0) {
                fieldValues.forEach((field) => {
                  const title = field.form_fields?.title || field.field_id;
                  formFields[title] = field.value;
                });
              }

              return {
                ...conv,
                message_count: messagesCount,
                form_fields: formFields,
              };
            } catch (err) {
              console.error(
                `Error getting data for conversation ${conv.id}:`,
                err
              );
              return { ...conv, message_count: 0 };
            }
          })
        );

        setConversations(conversationsWithData || []);
      } catch (err: any) {
        console.error("Error fetching agent conversations:", err);
        setError(err.message || "Failed to load conversations");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [agentId]);

  return { conversations, count, isLoading, error };
}
