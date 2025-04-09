
import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface Conversation {
  id: string;
  name: string;
  lastMessage: string;
  timestamp: string;
  unread?: boolean;
}

interface ConversationListProps {
  conversations: Conversation[];
  isLoading?: boolean;
}

const ConversationList = ({ conversations, isLoading = false }: ConversationListProps) => {
  const navigate = useNavigate();
  const { conversationId } = useParams();

  const handleSelectConversation = (id: string) => {
    navigate(`/inbox/${id}`);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Search header with full-width border */}
      <div className="p-4 border-b w-full">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input 
            className="pl-9"
            placeholder="Search conversations" 
          />
        </div>
      </div>

      {/* Conversations list */}
      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="p-4 text-center text-muted-foreground">Loading conversations...</div>
        ) : conversations.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground">No conversations yet</div>
        ) : (
          <div>
            {conversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                  conversationId === conversation.id ? "bg-gray-50" : ""
                }`}
                onClick={() => handleSelectConversation(conversation.id)}
              >
                <div className="flex justify-between mb-1">
                  <h3 className="font-medium">{conversation.name}</h3>
                  <span className="text-xs text-muted-foreground">{conversation.timestamp}</span>
                </div>
                <p className="text-sm text-muted-foreground truncate">{conversation.lastMessage}</p>
                {conversation.unread && (
                  <div className="mt-1">
                    <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">New</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConversationList;
