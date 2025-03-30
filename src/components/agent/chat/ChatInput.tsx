
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, RefreshCw } from "lucide-react";

type ChatInputProps = {
  isLoading: boolean;
  onSendMessage: (message: string) => void;
  isPublic?: boolean;
  isMobile?: boolean;
  brandColor: string;
  onReset?: () => void;
  canReset?: boolean;
};

export const ChatInput = ({ 
  isLoading, 
  onSendMessage, 
  isPublic,
  isMobile,
  brandColor,
  onReset,
  canReset
}: ChatInputProps) => {
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isLoading) return;
    
    onSendMessage(message);
    setMessage("");
  };

  return (
    <form 
      onSubmit={handleSubmit} 
      className={`flex gap-2 p-4 ${isPublic ? 'border-t' : ''} bg-white ${isPublic && isMobile ? 'sticky bottom-0 z-10' : ''}`}
    >
      <Input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type a message..."
        className="flex-1 rounded-full text-black" // Ensure text is black
        style={{ color: "black" }} // Additional styling to ensure text is black
        disabled={isLoading}
      />
      {canReset && onReset && (
        <Button 
          type="button"
          onClick={onReset}
          size="icon" 
          variant="outline"
          disabled={isLoading || !canReset}
          className="rounded-full h-10 w-10 flex-shrink-0 border-gray-300"
          title="Start new conversation"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      )}
      <Button 
        type="submit" 
        size="icon" 
        disabled={isLoading}
        className="rounded-full h-10 w-10 flex-shrink-0"
        style={{ backgroundColor: brandColor }}
      >
        <Send className="h-4 w-4" />
      </Button>
    </form>
  );
};
