import { useState } from "react";
import { MessageSquare, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import ChatSessionItem from "@/components/agent/chat/ChatSessionItem";
import { useAgentConversations } from "@/hooks/chat/useAgentConversations";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, ClipboardList } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type AgentChatHistoryTabProps = {
  agent: any;
};

interface Message {
  id: string;
  created_at: string;
  sender_type: "user" | "ai";
  content: string;
}

interface FormField {
  field_id: string;
  title: string;
  value: string;
}

const AgentChatHistoryTab = ({ agent }: AgentChatHistoryTabProps) => {
  const { conversations, isLoading, error } = useAgentConversations(agent?.id);
  const { toast } = useToast();
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [conversationMessages, setConversationMessages] = useState<Message[]>([]);
  const [conversationFormFields, setConversationFormFields] = useState<FormField[]>([]);
  const [conversationInfo, setConversationInfo] = useState<any>(null);
  const [loadingConversation, setLoadingConversation] = useState(false);

  // Show error toast if needed
  if (error) {
    toast({
      variant: "destructive",
      title: "Failed to load chat history",
      description: error || "An unexpected error occurred"
    });
  }

  const handleSessionClick = async (sessionId: string) => {
    if (sessionId === selectedConversationId) return;

    setSelectedConversationId(sessionId);
    setLoadingConversation(true);

    try {
      // Fetch conversation details
      const { data: convData, error: convError } = await supabase
        .from("conversations")
        .select("*")
        .eq("id", sessionId)
        .single();

      if (convError) throw convError;
      setConversationInfo(convData);

      // Fetch messages
      const { data, error: msgError } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", sessionId)
        .order("created_at", { ascending: true });

      if (msgError) throw msgError;
      setConversationMessages(data || []);

      // Fetch form field values
      const { data: fieldValues, error: fieldError } = await supabase
        .from("conversation_field_values")
        .select(`
          id,
          value,
          field_id,
          form_fields(title)
        `)
        .eq("conversation_id", sessionId);

      if (fieldError) {
        console.error("Error fetching form fields:", fieldError);
        setConversationFormFields([]);
      } else if (fieldValues && fieldValues.length > 0) {
        const formattedFields = fieldValues.map(fv => ({
          field_id: fv.field_id,
          title: fv.form_fields?.title || "Unknown Field",
          value: fv.value
        }));

        setConversationFormFields(formattedFields);
      } else {
        setConversationFormFields([]);
      }
    } catch (err) {
      console.error("Error loading conversation:", err);
      toast({
        variant: "destructive",
        title: "Error loading conversation",
        description: "Failed to load conversation details"
      });
    } finally {
      setLoadingConversation(false);
    }
  };

  // Filter conversations based on search term
  const filteredConversations = conversations.filter(
    conv => conv.summary?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      Object.values(conv.form_fields || {}).some(value =>
        value.toLowerCase().includes(searchTerm.toLowerCase())
      )
  );

  return (
    <div className="flex h-[calc(100vh-240px)] border rounded-md">
      {/* Left panel - Conversation list */}
      <div className="w-1/3 border-r flex flex-col">
        <div className="p-3 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <ScrollArea className="flex-1">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={MessageSquare}
                title={searchTerm ? "No matching conversations" : "No conversations yet"}
                description={searchTerm
                  ? "Try a different search term"
                  : "When users chat with your agent, conversations will appear here."
                }
              />
            </div>
          ) : (
            <div className="divide-y">
              {filteredConversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`p-3 hover:bg-accent/50 cursor-pointer ${selectedConversationId === conversation.id ? "bg-accent" : ""
                    }`}
                  onClick={() => handleSessionClick(conversation.id)}
                >
                  <div className="flex justify-between mb-1">
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(conversation.created_at), 'MMM d, yyyy • h:mm a')}
                    </span>
                    <span className="text-xs bg-muted rounded-full px-2">
                      {conversation.message_count} msgs
                    </span>
                  </div>
                  <div className="font-medium text-sm truncate">
                    {conversation.summary || "Conversation"}
                  </div>
                  {conversation.form_fields && Object.keys(conversation.form_fields).length > 0 && (
                    <div className="flex items-center text-xs text-muted-foreground mt-1">
                      <ClipboardList className="h-3 w-3 mr-1" />
                      <span className="truncate">
                        {Object.keys(conversation.form_fields).length} fields collected
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Right panel - Conversation detail */}
      <div className="w-2/3 flex flex-col">
        {!selectedConversationId ? (
          <div className="flex-1 flex items-center justify-center p-6 text-center">
            <div>
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-1">Select a conversation</h3>
              <p className="text-muted-foreground text-sm">
                Choose a conversation from the list to view the details
              </p>
            </div>
          </div>
        ) : loadingConversation ? (
          <div className="flex-1 flex items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : (
          <div className="flex flex-col h-full">
            {/* Conversation header */}
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="font-medium">Conversation Detail</h3>
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <span>{format(new Date(conversationInfo?.created_at), 'MMM d, yyyy • h:mm a')}</span>
                  <span>•</span>
                  <span>{conversationMessages.length} messages</span>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Form fields section */}
              {conversationFormFields.length > 0 && (
                <div className="p-4 border-b bg-muted/20">
                  <div className="flex items-center gap-1 mb-2 text-sm font-medium">
                    <ClipboardList className="h-4 w-4" />
                    <span>Collected Information</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    {conversationFormFields.map((field) => (
                      <div key={field.field_id} className="text-sm">
                        <span className="font-medium">{field.title}:</span>{" "}
                        <span className="text-muted-foreground">{field.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Messages section */}
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                  {conversationMessages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.sender_type === "ai" ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-[80%] px-4 py-2 rounded-lg ${message.sender_type === "ai"
                          ? "bg-primary/10 text-foreground"
                          : "bg-primary text-primary-foreground"
                          }`}
                      >
                        <div className="text-xs mb-1 opacity-70">
                          {message.sender_type === "ai" ? agent?.name || "Agent" : "User"}
                        </div>
                        <div className="whitespace-pre-wrap">{message.content}</div>
                        <div className="text-[10px] mt-1 opacity-70 text-right">
                          {format(new Date(message.created_at), 'h:mm a')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              {/* Summary section */}
              {conversationInfo?.summary && (
                <div className="p-3 border-t bg-muted/20">
                  <div className="text-sm">
                    <strong>Summary:</strong> {conversationInfo.summary}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentChatHistoryTab;
