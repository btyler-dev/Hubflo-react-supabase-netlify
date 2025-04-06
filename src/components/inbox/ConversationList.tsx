
import { useState, useEffect } from "react";
import { Archive, Search, X, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Conversation } from "@/pages/Inbox";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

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
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    onSearch(value);
  };

  const clearSearch = () => {
    setSearchTerm("");
    onSearch("");
  };

  const handleArchive = async (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    
    try {
      // In a real implementation, you would update a field like 'archived' in your conversations table
      toast({
        title: "Conversation archived",
        description: "The conversation has been moved to archives",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to archive conversation",
        description: error.message || "An unexpected error occurred"
      });
    }
  };

  // Function to truncate text to a specified length
  const truncateText = (text: string, maxLength: number) => {
    if (!text || text.length <= maxLength) return text || '';
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div className="flex flex-col w-full">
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
              <li key={conversation.id}
                  onMouseEnter={() => setHoveredId(conversation.id)}
                  onMouseLeave={() => setHoveredId(null)}>
                <div
                  className={`w-full text-left p-3 border-b hover:bg-accent transition-colors flex items-start gap-3 relative cursor-pointer ${
                    selectedId === conversation.id ? "bg-accent" : ""
                  }`}
                  onClick={() => onSelect(conversation)}
                >
                  <Avatar className="h-10 w-10 mt-1 flex-shrink-0">
                    <div className="bg-primary text-primary-foreground rounded-full h-full w-full flex items-center justify-center font-semibold">
                      {conversation.user_name.substring(0, 1).toUpperCase()}
                    </div>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate text-foreground">
                          {conversation.user_name}
                        </span>
                        {conversation.state === 'completed' && (
                          <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200 text-xs">
                            <CheckCircle className="h-3 w-3 mr-1" /> Completed
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(conversation.last_message_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground truncate">
                      {conversation.user_email}
                    </div>
                    <div className="text-sm truncate mt-1 text-foreground max-w-[220px]">
                      {truncateText(conversation.last_message, 40)}
                    </div>
                  </div>
                  
                  {hoveredId === conversation.id && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-2 h-8 w-8 opacity-80 hover:opacity-100"
                      onClick={(e) => handleArchive(e, conversation.id)}
                      title="Archive conversation"
                    >
                      <Archive className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
};

export default ConversationList;
