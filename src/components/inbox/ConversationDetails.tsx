
import { useState } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar } from "@/components/ui/avatar";
import ChatBubble from "@/components/agent/ChatBubble";
import InboxEmptyState from "./InboxEmptyState";
import { useAuth } from "@/contexts/AuthContext";

// Define message type to match what ChatBubble expects
type ChatMessage = {
  type: "user" | "agent";
  content: string;
  timestamp?: string;
};

interface ConversationDetailsProps {
  conversation?: {
    id: string;
    agent_name: string;
    last_message_at: string;
  };
}

const ConversationDetails = ({ conversation }: ConversationDetailsProps) => {
  const { user } = useAuth();
  const [newMessage, setNewMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Demo messages
  useState(() => {
    if (conversation) {
      // Initialize with some demo messages that match the ChatMessage type
      setMessages([
        {
          type: "user",
          content: "Hello, I need help with my account.",
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          type: "agent",
          content: "Hi there! I'd be happy to help with your account. What seems to be the issue?",
          timestamp: new Date(Date.now() - 3500000).toISOString(),
        },
        {
          type: "user",
          content: "I can't reset my password. The reset link isn't being sent to my email.",
          timestamp: new Date(Date.now() - 3400000).toISOString(),
        },
        {
          type: "agent",
          content: "I'm sorry to hear that. Let me check your account. Could you please confirm your email address?",
          timestamp: new Date(Date.now() - 3300000).toISOString(),
        },
      ]);
    }
  }, [conversation]);

  const handleSendMessage = () => {
    if (newMessage.trim() && conversation) {
      // Add user message
      const userMessage: ChatMessage = {
        type: "user",
        content: newMessage,
        timestamp: new Date().toISOString(),
      };
      
      setMessages((prev) => [...prev, userMessage]);
      setNewMessage("");
      
      // Simulate agent response after a short delay
      setTimeout(() => {
        const agentMessage: ChatMessage = {
          type: "agent",
          content: "Thank you for your message. I'll look into this for you right away.",
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, agentMessage]);
      }, 1000);
    }
  };

  if (!conversation) {
    return <InboxEmptyState />;
  }

  return (
    <div className="flex flex-col h-full">
      {/* Conversation header */}
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <div className="bg-primary text-white rounded-full h-full w-full flex items-center justify-center font-semibold text-sm">
              {conversation.agent_name.substring(0, 1).toUpperCase()}
            </div>
          </Avatar>
          <div>
            <h3 className="font-semibold">{conversation.agent_name}</h3>
            <p className="text-xs text-muted-foreground">
              Last active: {new Date(conversation.last_message_at).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Messages area */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message, index) => (
            <ChatBubble 
              key={index} 
              type={message.type}
              content={message.content}
              timestamp={message.timestamp}
            />
          ))}
        </div>
      </ScrollArea>

      {/* Message input */}
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Textarea
            placeholder="Type your message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className="min-h-[60px]"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
          />
          <Button onClick={handleSendMessage} className="self-end">
            <SendHorizontal className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConversationDetails;
