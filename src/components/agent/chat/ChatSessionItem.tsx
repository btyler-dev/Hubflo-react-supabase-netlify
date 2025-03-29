
import { Calendar, Clock, User } from "lucide-react";
import { format } from "date-fns";

export interface ChatSession {
  id: string;
  created_at: string;
  user_id: string;
  message_count: number;
  last_message: string;
}

interface ChatSessionItemProps {
  session: ChatSession;
  onClick?: () => void;
}

const ChatSessionItem = ({ session, onClick }: ChatSessionItemProps) => {
  return (
    <div 
      className="border rounded-lg p-4 hover:bg-accent/50 transition-colors cursor-pointer"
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
      <div className="flex justify-between items-center">
        <p className="text-sm truncate max-w-md">{session.last_message}</p>
        <div className="px-2 py-0.5 bg-muted rounded-full text-xs">
          {session.message_count} messages
        </div>
      </div>
    </div>
  );
};

export default ChatSessionItem;
