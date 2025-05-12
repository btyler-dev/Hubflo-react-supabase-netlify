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
              const truncatedMessage = conversation.last_message?.length > 60
                ? `${conversation.last_message.substring(0, 60)}...`
                : conversation.last_message || "No message content";

              // Additional metadata to display
              const messageCount = conversation.message_count || 0;
              const messageInfo = messageCount > 0 ? `${messageCount} messages` : "No messages";

              return (
                <div
                  key={conversation.id}
                  className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${selectedId === conversation.id ? "bg-gray-50" : ""
                    }`}
                  onClick={() => handleSelectConversation(conversation)}
                >
                  <div className="flex justify-between mb-1">
                    <h3 className="font-medium truncate max-w-[70%]">{conversation.user_name}</h3>
                    <span className="text-xs text-muted-foreground">
                      {new Date(conversation.last_message_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between mt-1 mb-2">
                    <span className="text-xs text-muted-foreground">{conversation.agent_name}</span>
                    <span className="text-xs text-muted-foreground">{messageInfo}</span>
                  </div>
                  <p className="text-sm text-muted-foreground break-words">
                    {truncatedMessage}
                  </p>
                  <div className="mt-1 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      {conversation.state === 'open' ? (
                        <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">Open</span>
                      ) : (
                        <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">Completed</span>
                      )}
                      
                      {conversation.event_scheduled && (
                        <span className="bg-purple-500 text-white text-xs px-2 py-0.5 rounded-full flex items-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          Meeting
                        </span>
                      )}
                    </div>
                  </div>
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
