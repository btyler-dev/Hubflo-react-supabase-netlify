
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";

type ChatInputProps = {
  isLoading: boolean;
  onSendMessage: (message: string) => void;
  isPublic?: boolean;
  isMobile?: boolean;
  brandColor: string;
};

export const ChatInput = ({ 
  isLoading, 
  onSendMessage, 
  isPublic,
  isMobile,
  brandColor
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
      className={`flex gap-2 p-4 ${isPublic ? 'border-t' : ''} bg-white ${isPublic && isMobile ? 'fixed bottom-0 left-0 right-0 z-10' : ''}`}
    >
      <Input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type a message..."
        className="flex-1 rounded-full"
        disabled={isLoading}
      />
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
