
import { Inbox } from "lucide-react";

const InboxEmptyState = () => {
  return (
    <div className="flex flex-col items-center justify-center h-full p-6">
      <Inbox className="h-12 w-12 text-muted-foreground mb-4" />
      <h3 className="text-lg font-medium mb-2 text-foreground">No conversation selected</h3>
      <p className="text-muted-foreground text-center max-w-md">
        Select a conversation from the list to view its details
      </p>
    </div>
  );
};

export default InboxEmptyState;
