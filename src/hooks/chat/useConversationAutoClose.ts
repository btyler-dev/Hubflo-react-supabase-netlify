import { useEffect, useRef } from "react";
import { ChatMessage, ConversationState } from "@/components/agent/chat/types";
import { updateConversationState } from "@/services/messages";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Time in milliseconds before a conversation is auto-closed
const AUTO_CLOSE_TIMEOUT = 10 * 60 * 1000; // 10 minutes

const SUBMIT_AND_CLOSE_PATTERN = /<b>Submit & Close<\/b>/i;

interface UseConversationAutoCloseProps {
  messages?: ChatMessage[] | null;
  conversationId: string | null;
  conversationState?: ConversationState;
  setConversationState?: (state: ConversationState) => void;
}

export const useConversationAutoClose = ({
  messages = [],
  conversationId = null,
  conversationState = "open",
  setConversationState = () => {},
}: UseConversationAutoCloseProps) => {
  const processingRef = useRef(false);
  const { toast } = useToast();

  useEffect(() => {
    // Early return if messages is null or undefined
    if (!messages || !Array.isArray(messages)) {
      return;
    }

    const processAutoClose = async () => {
      // If conversation is already completed or being processed, no need to check
      if (
        !conversationId ||
        conversationState === "completed" ||
        processingRef.current
      ) {
        return;
      }

      // Get the last message in the conversation
      const lastMessage = messages[messages.length - 1];
      if (!lastMessage || lastMessage.type !== "agent") {
        return;
      }

      // Check if the last message contains the auto-close pattern
      if (SUBMIT_AND_CLOSE_PATTERN.test(lastMessage.content)) {
        // Prevent concurrent processing
        if (processingRef.current) return;
        processingRef.current = true;

        try {
          console.log(
            "[DEBUG-FIELD-VALUES-AUTO] Auto-closing detected: Updating conversation state to completed"
          );
          // Update conversation state to completed
          const { error: updateError } = await updateConversationState(
            conversationId,
            "completed"
          );

          if (updateError) {
            console.error(
              "[DEBUG-FIELD-VALUES-AUTO] Error updating conversation state:",
              updateError
            );
            processingRef.current = false;
            return;
          }

          // Call extract-form-fields function to extract structured data
          console.log(
            "[DEBUG-FIELD-VALUES-AUTO] Calling extract-form-fields function"
          );
          const { data, error: extractError } = await supabase.functions.invoke(
            "extract-form-fields",
            {
              body: {
                conversationId: conversationId,
                agentId: null, // The function will handle the lookup
              },
            }
          );

          if (extractError) {
            console.error(
              "[DEBUG-FIELD-VALUES-AUTO] Error extracting form fields:",
              extractError
            );
          } else {
            console.log(
              "[DEBUG-FIELD-VALUES-AUTO] Form fields extracted and saved successfully by edge function"
            );
            // Field values and summary are now saved by the edge function
          }

          // Set the state to completed in the UI
          if (setConversationState) {
            setConversationState("completed");
          }
          console.log(
            "[DEBUG-FIELD-VALUES-AUTO] Conversation auto-closed successfully"
          );

          toast({
            title: "Conversation closed",
            description:
              "This conversation has been automatically closed due to inactivity.",
          });
        } catch (error) {
          console.error(
            "[DEBUG-FIELD-VALUES-AUTO] Error in auto-close process:",
            error
          );
        } finally {
          processingRef.current = false;
        }
      }
    };

    processAutoClose();
  }, [
    messages,
    conversationId,
    conversationState,
    setConversationState,
    toast,
  ]);
};
