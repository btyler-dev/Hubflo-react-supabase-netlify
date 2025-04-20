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
                  className={`p-3 hover:bg-accent/50 cursor-pointer transition-colors ${selectedConversationId === conversation.id ? "bg-accent border-l-2 border-primary" : ""
                    }`}
                  onClick={() => handleSessionClick(conversation.id)}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                      <User className="h-3 w-3 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-medium truncate">
                          {conversation.user_id || "Anonymous User"}
                        </span>
                        <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                          {format(new Date(conversation.created_at), 'MMM d, h:mm a')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pl-8">
                    <div className="font-medium text-sm truncate mb-1">
                      {conversation.summary || "Conversation"}
                    </div>

                    <div className="flex items-center justify-between">
                      {conversation.form_fields && Object.keys(conversation.form_fields).length > 0 ? (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <ClipboardList className="h-3 w-3" />
                          <span className="truncate">
                            {Object.keys(conversation.form_fields).length} fields
                          </span>
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">No data collected</div>
                      )}

                      <div className="flex items-center gap-1">
                        <MessageSquare className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs bg-muted/50 rounded-full px-1.5 py-0.5">
                          {conversation.message_count}
                        </span>
                      </div>
                    </div>
                  </div>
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
            <div className="p-4 border-b bg-muted/10 flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <MessageSquare className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium">{conversationInfo?.summary?.split('.')[0] || "Conversation"}</h3>
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(conversationInfo?.created_at), 'MMM d, yyyy')}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {format(new Date(conversationInfo?.created_at), 'h:mm a')}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" />
                      {conversationMessages.length} messages
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Form fields section */}
              {conversationFormFields.length > 0 && (
                <div className="p-4 border-b bg-muted/10">
                  <div className="flex items-start gap-2">
                    <div className="bg-primary/20 rounded-full p-1 mt-0.5">
                      <ClipboardList className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium mb-2">Collected Information</div>
                      <div className="grid grid-cols-2 gap-x-6 gap-y-2 bg-muted/20 p-3 rounded-md">
                        {conversationFormFields.map((field) => (
                          <div key={field.field_id} className="flex flex-col">
                            <span className="text-xs font-medium text-muted-foreground">{field.title}</span>
                            <span className="text-sm">{field.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Messages section */}
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                  {conversationMessages.map((message, index) => {
                    const isAi = message.sender_type === "ai";
                    const isConsecutive = index > 0 && conversationMessages[index - 1].sender_type === message.sender_type;

                    return (
                      <div
                        key={message.id}
                        className={`flex ${isAi ? "justify-start" : "justify-end"}`}
                      >
                        {isAi && !isConsecutive && (
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center mr-2 mt-2">
                            <span className="text-xs font-medium">{agent?.name?.[0] || "A"}</span>
                          </div>
                        )}
                        {isAi && isConsecutive && <div className="w-8 mr-2"></div>}

                        <div
                          className={`relative px-4 py-2 rounded-2xl max-w-[75%] ${isAi
                            ? "bg-muted border border-border text-foreground rounded-tl-none"
                            : "bg-primary text-primary-foreground rounded-tr-none"
                            } ${isConsecutive ? 'mt-1' : 'mt-4'}`}
                        >
                          {!isConsecutive && (
                            <div className={`absolute ${isAi ? "-top-4 left-0" : "-top-4 right-0"} text-xs text-muted-foreground`}>
                              {isAi ? agent?.name || "Agent" : "User"}
                            </div>
                          )}

                          <div className="whitespace-pre-wrap text-sm">{message.content}</div>

                          <div className="text-[10px] mt-1 opacity-70 text-right">
                            {format(new Date(message.created_at), 'h:mm a')}
                          </div>

                          {/* Chat bubble tail */}
                          {!isConsecutive && (
                            <div
                              className={`absolute -top-2 ${isAi ? "left-[-8px]" : "right-[-8px]"} w-4 h-4 overflow-hidden`}
                            >
                              <div
                                className={`absolute transform rotate-45 w-3 h-3 ${isAi
                                  ? "bg-muted border border-border"
                                  : "bg-primary"
                                  }`}
                                style={{
                                  top: '50%',
                                  left: '50%',
                                  transform: 'translate(-50%, -50%) rotate(45deg)'
                                }}
                              />
                            </div>
                          )}
                        </div>

                        {!isAi && !isConsecutive && (
                          <div className="w-8 h-8 rounded-full bg-primary ml-2 flex items-center justify-center text-primary-foreground mt-2">
                            <span className="text-xs font-medium">U</span>
                          </div>
                        )}
                        {!isAi && isConsecutive && <div className="w-8 ml-2"></div>}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>

              {/* Summary section */}
              {conversationInfo?.summary && (
                <div className="p-4 border-t bg-muted/10">
                  <div className="flex items-start gap-2">
                    <div className="bg-primary/20 rounded-full p-1 mt-0.5">
                      <ClipboardList className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <div className="text-sm font-medium mb-1">Conversation Summary</div>
                      <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {conversationInfo.summary}
                      </div>
                    </div>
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
