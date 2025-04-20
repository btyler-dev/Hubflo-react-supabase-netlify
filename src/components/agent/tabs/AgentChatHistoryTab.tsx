import { useState } from "react";
import { MessageSquare, Search, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { useAgentConversations } from "@/hooks/chat/useAgentConversations";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, ClipboardList } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from 'react-markdown';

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
  selectedConversation: "border-l-2 border-indigo-500 bg-indigo-50",
  conversationHover: "hover:bg-slate-50",
  messageCount: "bg-indigo-100 text-indigo-700"
};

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
      const messageCount = data?.length || 0;
      console.log(`[DEBUG] Loaded ${messageCount} messages for conversation ${sessionId}`);
      setConversationMessages(data || []);

      // Find the corresponding conversation in our list to compare counts
      const listConversation = conversations.find(c => c.id === sessionId);
      if (listConversation) {
        console.log(`[DEBUG] List shows ${listConversation.message_count} messages vs ${messageCount} loaded`);
        if (listConversation.message_count !== messageCount) {
          console.warn(`[DEBUG] Message count discrepancy for conversation ${sessionId}: list shows ${listConversation.message_count}, loaded ${messageCount}`);
        }
      }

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
    <div className="flex h-[calc(100vh-240px)] border rounded-md overflow-hidden shadow-sm">
      {/* Left column - Conversation list (25%) */}
      <div className="w-1/4 border-r flex flex-col bg-white">
        <div className="p-3 border-b bg-slate-50">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search conversations..."
              className="pl-8 border-slate-200 focus-visible:ring-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <ScrollArea className="flex-1">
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
                  : "When users chat with your agent, conversations will appear here."
                }
                iconClassName="text-indigo-400"
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredConversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`p-3 ${colors.conversationHover} cursor-pointer transition-colors ${selectedConversationId === conversation.id ? colors.selectedConversation : ""
                    }`}
                  onClick={() => handleSessionClick(conversation.id)}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className={`w-6 h-6 rounded-full ${colors.agentIcon} flex items-center justify-center`}>
                      <User className="h-3 w-3" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-medium truncate">
                          {conversation.user_id || "Anonymous User"}
                        </span>
                        <span className="text-[10px] text-slate-500 whitespace-nowrap">
                          {format(new Date(conversation.created_at), 'MMM d, h:mm a')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pl-8">
                    <div className="font-medium text-sm truncate mb-1 text-slate-800">
                      {conversation.summary || "Conversation"}
                    </div>

                    <div className="flex items-center justify-between">
                      {conversation.form_fields && Object.keys(conversation.form_fields).length > 0 ? (
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <ClipboardList className="h-3 w-3" />
                          <span className="truncate">
                            {Object.keys(conversation.form_fields).length} fields
                          </span>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500">No data collected</div>
                      )}

                      <div className="flex items-center gap-1">
                        <MessageSquare className="h-3 w-3 text-slate-400" />
                        <span className={`text-xs ${colors.messageCount} rounded-full px-1.5 py-0.5`}>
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

      {/* Middle column - Chat messages (45%) */}
      <div className="w-[45%] flex flex-col bg-slate-50">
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
          <div className="flex flex-col h-full">
            {/* Conversation header */}
            <div className="p-4 border-b bg-white flex items-center justify-between sticky top-0 z-10 shadow-sm">
              <div className="flex items-center gap-3">
                <div className={`h-10 w-10 rounded-full ${colors.agentIcon} flex items-center justify-center`}>
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-medium text-slate-800">{conversationInfo?.summary?.split('.')[0] || "Conversation"}</h3>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(conversationInfo?.created_at), 'MMM d, yyyy')}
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
                        <div className={`w-8 h-8 rounded-full ${colors.agentIcon} flex items-center justify-center mr-2 mt-2`}>
                          <span className="text-xs font-medium">{agent?.name?.[0] || "A"}</span>
                        </div>
                      )}
                      {isAi && isConsecutive && <div className="w-8 mr-2"></div>}

                      <div
                        className={`relative px-4 py-2 rounded-2xl max-w-[85%] shadow-sm ${isAi
                          ? `${colors.agentBubble} border ${colors.agentText} rounded-tl-none`
                          : `${colors.userBubble} ${colors.userText} rounded-tr-none`
                          } ${isConsecutive ? 'mt-1' : 'mt-4'}`}
                      >
                        {!isConsecutive && (
                          <div className={`absolute ${isAi ? "-top-4 left-0" : "-top-4 right-0"} text-xs ${isAi ? "text-blue-500" : "text-indigo-300"}`}>
                            {isAi ? agent?.name || "Agent" : "User"}
                          </div>
                        )}

                        <div className="whitespace-pre-wrap text-sm">
                          {isAi ? (
                            <div className="prose prose-sm max-w-none prose-headings:text-blue-800 prose-a:text-blue-600">
                              <ReactMarkdown>
                                {message.content}
                              </ReactMarkdown>
                            </div>
                          ) : (
                            message.content
                          )}
                        </div>

                        <div className={`text-[10px] mt-1 text-right ${isAi ? "text-blue-400" : "text-indigo-200"}`}>
                          {format(new Date(message.created_at), 'h:mm a')}
                        </div>

                        {/* Chat bubble tail */}
                        {!isConsecutive && (
                          <div
                            className={`absolute -top-2 ${isAi ? "left-[-8px]" : "right-[-8px]"} w-4 h-4 overflow-hidden`}
                          >
                            <div
                              className={`absolute ${isAi
                                ? `${colors.agentBubble} border border-blue-200`
                                : colors.userBubble
                                }`}
                              style={{
                                top: '50%',
                                left: '50%',
                                transform: 'translate(-50%, -50%) rotate(45deg)',
                                width: '12px',
                                height: '12px'
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {!isAi && !isConsecutive && (
                        <div className={`w-8 h-8 rounded-full ${colors.userIcon} ml-2 flex items-center justify-center mt-2`}>
                          <span className="text-xs font-medium">U</span>
                        </div>
                      )}
                      {!isAi && isConsecutive && <div className="w-8 ml-2"></div>}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>

      {/* Right column - Summary and details (30%) */}
      <div className="w-[30%] flex flex-col border-l bg-white">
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
          <div className="flex flex-col h-full overflow-auto">
            <div className="p-4 border-b bg-slate-50">
              <h3 className="text-lg font-medium text-slate-800 mb-1">Conversation Details</h3>
              <p className="text-sm text-slate-500">
                Information collected during this conversation
              </p>
            </div>

            {/* Created date section */}
            <div className="p-4 border-b">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-blue-50 p-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-slate-800">Created</h4>
                  <p className="text-sm text-slate-600">
                    {format(new Date(conversationInfo?.created_at), 'MMMM d, yyyy')} at {format(new Date(conversationInfo?.created_at), 'h:mm a')}
                  </p>
                </div>
              </div>
            </div>

            {/* User information section */}
            <div className="p-4 border-b">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-indigo-50 p-2">
                  <User className="h-4 w-4 text-indigo-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-slate-800">User</h4>
                  <p className="text-sm text-slate-600">
                    {conversationInfo?.user_id || "Anonymous User"}
                  </p>
                </div>
              </div>
            </div>

            {/* Form fields section */}
            {conversationFormFields.length > 0 && (
              <div className={`p-4 border-b`}>
                <div className="flex items-start gap-3 mb-3">
                  <div className={`rounded-full ${colors.formFieldIcon} p-2`}>
                    <ClipboardList className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-slate-800">Collected Information</h4>
                    <p className="text-xs text-slate-500">
                      {conversationFormFields.length} fields collected
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pl-11">
                  {conversationFormFields.map((field) => (
                    <div key={field.field_id} className="bg-white rounded-md p-3 border border-slate-200 shadow-sm">
                      <h5 className="text-xs font-medium text-slate-500 mb-1">{field.title}</h5>
                      <p className="text-sm text-slate-800 break-words">{field.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary section */}
            {conversationInfo?.summary && (
              <div className={`p-4 border-b`}>
                <div className="flex items-start gap-3">
                  <div className={`rounded-full ${colors.summaryIcon} p-2`}>
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-slate-800">Conversation Summary</h4>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                      {conversationInfo.summary}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Status section */}
            <div className="p-4 border-b">
              <div className="flex items-start gap-3">
                <div className={`rounded-full ${conversationInfo?.state === 'completed' ? 'bg-emerald-50' : 'bg-amber-50'} p-2`}>
                  <div className={`h-4 w-4 rounded-full ${conversationInfo?.state === 'completed' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-slate-800">Status</h4>
                  <p className="text-sm">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium capitalize ${conversationInfo?.state === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                      {conversationInfo?.state || 'open'}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Stats section */}
            <div className="p-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-md">
                  <p className="text-xs text-slate-500 mb-1">Messages</p>
                  <p className="text-xl font-semibold text-slate-800">{conversationMessages.length}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-md">
                  <p className="text-xs text-slate-500 mb-1">Fields</p>
                  <p className="text-xl font-semibold text-slate-800">{conversationFormFields.length}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentChatHistoryTab;
