import { useState } from "react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Conversation } from "@/pages/Inbox-new";
import { Search, MessageSquare, User } from "lucide-react";
import { format } from "date-fns";
import { EmptyState } from "@/components/ui/empty-state";

interface ConversationListProps {
    conversations: Conversation[];
    selectedId?: string;
    onSelect: (conversation: Conversation | null) => void;
    onSearch: (term: string) => void;
    isLoading: boolean;
}

const ConversationList = ({
    conversations,
    selectedId,
    onSelect,
    onSearch,
    isLoading
}: ConversationListProps) => {
    const [searchTerm, setSearchTerm] = useState("");

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const term = e.target.value;
        setSearchTerm(term);
        onSearch(term);
    };

    return (
        <div className="flex flex-col h-full">
            <div className="p-3 border-b">
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search conversations..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                        className="pl-8"
                    />
                </div>
            </div>

            <ScrollArea className="flex-1">
                {conversations.length === 0 ? (
                    <div className="p-4">
                        <EmptyState
                            icon={MessageSquare}
                            title={searchTerm ? "No conversations found" : "No conversations yet"}
                            description={
                                searchTerm
                                    ? "Try a different search term"
                                    : "When users chat with your agents, conversations will appear here"
                            }
                        />
                    </div>
                ) : (
                    <div className="divide-y">
                        {conversations.map((conversation) => (
                            <div
                                key={conversation.id}
                                className={`p-3 hover:bg-muted cursor-pointer transition-colors ${selectedId === conversation.id ? "bg-muted border-l-2 border-primary" : ""
                                    }`}
                                onClick={() => onSelect(conversation)}
                            >
                                <div className="flex items-start gap-3">
                                    <div className="bg-primary-foreground text-primary rounded-full h-8 w-8 flex items-center justify-center">
                                        <User className="h-4 w-4" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between">
                                            <span className="font-medium truncate">
                                                {conversation.user_name}
                                            </span>
                                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                                                {format(new Date(conversation.last_message_at), "MMM d, h:mm a")}
                                            </span>
                                        </div>
                                        <p className="text-sm truncate text-muted-foreground">
                                            {conversation.last_message}
                                        </p>
                                        <div className="flex items-center justify-between mt-1">
                                            <div className="flex items-center gap-1">
                                                <MessageSquare className="h-3 w-3 text-muted-foreground" />
                                                <span className="text-xs text-muted-foreground">
                                                    {conversation.message_count || 0} messages
                                                </span>
                                            </div>
                                            <div className="text-xs bg-secondary text-secondary-foreground rounded-full px-2 py-0.5">
                                                {conversation.state}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </ScrollArea>
        </div>
    );
};

export default ConversationList; 