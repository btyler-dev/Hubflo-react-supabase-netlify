
import { useState } from "react";
import { Check, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Conversation } from "@/pages/Inbox";

interface ConversationListProps {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (conversation: Conversation) => void;
  onSearch: (term: string) => void;
}

const ConversationList = ({
  conversations,
  selectedId,
  onSelect,
  onSearch,
}: ConversationListProps) => {
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    onSearch(value);
  };

  const clearSearch = () => {
    setSearchTerm("");
    onSearch("");
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search bar */}
      <div className="p-3 border-b">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search conversations..."
            className="pl-8 pr-8"
            value={searchTerm}
            onChange={handleSearchChange}
          />
          {searchTerm && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1.5 h-5 w-5 p-0"
              onClick={clearSearch}
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>

      {/* Conversation list */}
      <ScrollArea className="flex-1">
        {conversations.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground">
            No conversations found
          </div>
        ) : (
          <ul>
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  className={`w-full text-left p-3 border-b hover:bg-accent transition-colors flex items-start gap-3 ${
                    selectedId === conversation.id ? "bg-accent" : ""
                  }`}
                  onClick={() => onSelect(conversation)}
                >
                  <Avatar className="h-10 w-10 mt-1">
                    <div className="bg-primary text-white rounded-full h-full w-full flex items-center justify-center font-semibold">
                      {conversation.agent_name.substring(0, 1).toUpperCase()}
                    </div>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <span className="font-medium truncate">
                        {conversation.agent_name}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(conversation.last_message_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground truncate">
                      {conversation.user_name}
                    </div>
                    <div className="text-sm truncate mt-1">
                      {conversation.last_message}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
};

export default ConversationList;
