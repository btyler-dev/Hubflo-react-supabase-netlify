
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { X, ChevronLeft } from "lucide-react";
import ChatBubble from "@/components/agent/ChatBubble";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage } from "@/components/agent/chat/types";
import { useToast } from "@/hooks/use-toast";

interface ConversationDetailsProps {
  conversationId: string;
  onClose: () => void;
}

const ConversationDetails = ({ conversationId, onClose }: ConversationDetailsProps) => {
  const [conversation, setConversation] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchConversationDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const fetchConversationDetails = async () => {
    setIsLoading(true);
    try {
      // First get the conversation details
      const { data: conversationData, error: conversationError } = await supabase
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
        .eq("id", conversationId)
        .single();

      if (conversationError) throw conversationError;
      setConversation(conversationData);

      // Now get the messages for this conversation
      if (conversationData.session_id) {
        const { data: messagesData, error: messagesError } = await supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", conversationData.session_id)
          .order("created_at", { ascending: true });

        if (messagesError) throw messagesError;

        // Transform to ChatMessage format
        const formattedMessages = messagesData.map(msg => ({
          type: msg.role === 'user' ? 'user' : 'agent',
          content: msg.content
        }));

        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error("Error fetching conversation details:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load conversation details.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-full p-4 space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
        {[...Array(5)].map((_, index) => (
          <div key={index} className={`flex ${index % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
            <Skeleton className={`h-24 w-2/3 rounded-lg`} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center p-3 border-b">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onClose} className="md:hidden">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="font-medium">
            {conversation?.agents?.title || "Conversation"}
          </h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message, index) => (
            <ChatBubble
              key={index}
              message={message}
              isUser={message.type === 'user'}
            />
          ))}
          {messages.length === 0 && (
            <div className="flex items-center justify-center h-full p-6">
              <p className="text-muted-foreground text-center">No messages in this conversation</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

export default ConversationDetails;
