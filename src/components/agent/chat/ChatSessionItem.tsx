import { Calendar, Clock, User, ClipboardList, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface ChatSession {
  id: string;
  created_at: string;
  user_id: string;
  message_count: number;
  last_message: string;
  form_fields?: Record<string, string>; // Add form fields data
}

interface ChatSessionItemProps {
  session: ChatSession;
  onClick?: () => void;
}

const ChatSessionItem = ({ session, onClick }: ChatSessionItemProps) => {
  // Function to render form field summary
  const renderFormFieldsSummary = () => {
    const fields = session.form_fields;

    if (!fields || Object.keys(fields).length === 0) {
      return <span className="text-muted-foreground text-xs">No data collected</span>;
    }

    const fieldKeys = Object.keys(fields);
    const firstField = fieldKeys[0];
    const firstValue = fields[firstField];
    const otherFieldsCount = fieldKeys.length - 1;

    return (
      <div className="flex items-center gap-1">
        <span className="text-xs font-medium">{firstField}:</span>
        <span className="text-xs truncate">{truncateText(firstValue, 15)}</span>
        {otherFieldsCount > 0 && (
          <Badge variant="outline" className="text-[10px] py-0 h-4">
            +{otherFieldsCount} more
          </Badge>
        )}
      </div>
    );
  };

  // Function to truncate text
  const truncateText = (text: string, maxLength: number) => {
    if (!text || text.length <= maxLength) return text || '';
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div
      className="border rounded-lg p-4 hover:bg-accent/50 transition-colors cursor-pointer group"
      onClick={onClick}
    >
      <div className="flex justify-between mb-2">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Anonymous User</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>{format(new Date(session.created_at), 'MMM d, yyyy')}</span>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>{format(new Date(session.created_at), 'h:mm a')}</span>
          </div>
        </div>
      </div>
      <div className="flex justify-between items-center mb-2">
        <p className="text-sm truncate max-w-md">{session.last_message}</p>
        <div className="px-2 py-0.5 bg-muted rounded-full text-xs">
          {session.message_count} messages
        </div>
      </div>
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-1">
          <ClipboardList className="h-3 w-3 text-muted-foreground" />
          <div className="text-sm">{renderFormFieldsSummary()}</div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => {
            e.stopPropagation(); // Prevent double triggering with the parent onClick
            onClick && onClick();
          }}
        >
          <MessageSquare className="h-3 w-3 mr-1" />
          View Conversation
        </Button>
      </div>
    </div>
  );
};

export default ChatSessionItem;
