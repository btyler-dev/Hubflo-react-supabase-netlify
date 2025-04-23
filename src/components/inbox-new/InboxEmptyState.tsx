import { MessageSquare } from "lucide-react";

const InboxEmptyState = () => {
    return (
        <div className="flex flex-col items-center justify-center h-full p-6 text-center">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                <MessageSquare className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-1">Select a conversation</h3>
            <p className="text-muted-foreground max-w-md">
                Choose a conversation from the list to view messages
            </p>
        </div>
    );
};

export default InboxEmptyState; 