
import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Conversation } from "@/pages/Inbox";

interface ConversationListProps {
  conversations: Conversation[];
  selectedId?: string | null;
  onSelect: (conversation: Conversation) => void;
  onSearch: (term: string) => void;
  isLoading?: boolean;
}

const ConversationList = ({ 
  conversations, 
  selectedId,
  onSelect, 
  onSearch,
  isLoading = false 
}: ConversationListProps) => {
  const [searchInput, setSearchInput] = useState("");

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchInput(e.target.value);
    onSearch(e.target.value);
  };

  const handleSelectConversation = (conversation: Conversation) => {
    onSelect(conversation);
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
            value={searchInput}
            onChange={handleSearchChange}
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
            {conversations.map((conversation) => {
              const isNew = false; // We'll determine this based on conversation state or other factors
              const truncatedMessage = conversation.last_message?.length > 60 
                ? `${conversation.last_message.substring(0, 60)}...` 
                : conversation.last_message;
                
              return (
                <div
                  key={conversation.id}
                  className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedId === conversation.id ? "bg-gray-50" : ""
                  }`}
                  onClick={() => handleSelectConversation(conversation)}
                >
                  <div className="flex justify-between mb-1">
                    <h3 className="font-medium">{conversation.user_name}</h3>
                    <span className="text-xs text-muted-foreground">
                      {new Date(conversation.last_message_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{truncatedMessage}</p>
                  {conversation.state === 'open' && (
                    <div className="mt-1">
                      <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">New</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConversationList;
