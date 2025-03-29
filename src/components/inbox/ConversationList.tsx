
import { useState } from "react";
import { Search, Filter, Inbox, MessageSquare } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuRadioGroup, 
  DropdownMenuRadioItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

interface Conversation {
  id: string;
  session_id: string;
  agent_id: string;
  message_count: number;
  started_at: string;
  last_message_at: string;
  last_message: string;
  agents: {
    title: string;
    avatar_url: string;
  };
}

interface ConversationListProps {
  conversations: Conversation[];
  isLoading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onSearch: (query: string) => void;
  onFilterChange: (filter: string) => void;
  searchQuery: string;
  currentFilter: string;
}

const ConversationList = ({
  conversations,
  isLoading,
  selectedId,
  onSelect,
  onSearch,
  onFilterChange,
  searchQuery,
  currentFilter
}: ConversationListProps) => {
  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalSearchQuery(e.target.value);
    onSearch(e.target.value);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b">
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search conversations"
              className="pl-9"
              value={localSearchQuery}
              onChange={handleSearchInput}
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuRadioGroup
                value={currentFilter}
                onValueChange={onFilterChange}
              >
                <DropdownMenuRadioItem value="all">All Conversations</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="unread">Unread</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="flagged">Flagged</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Inbox className="h-4 w-4" />
            <span>
              {conversations.length} 
              {conversations.length === 1 ? " conversation" : " conversations"}
            </span>
          </span>
        </div>
      </div>

      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="p-4 space-y-4">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="flex flex-col gap-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : conversations.length > 0 ? (
          <div className="divide-y">
            {conversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`p-3 hover:bg-accent/50 cursor-pointer transition-colors ${
                  selectedId === conversation.id ? "bg-accent" : ""
                }`}
                onClick={() => onSelect(conversation.id)}
              >
                <div className="flex justify-between mb-1">
                  <span className="font-medium">
                    {conversation.agents?.title || "Unknown Agent"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {conversation.last_message_at && format(new Date(conversation.last_message_at), 'MMM d, h:mm a')}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground truncate mb-1">
                  {conversation.last_message}
                </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    <span>{conversation.message_count || 0} messages</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full p-6">
            <p className="text-muted-foreground text-center">No conversations found</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
};

export default ConversationList;
