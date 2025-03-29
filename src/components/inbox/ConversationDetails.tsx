
import { useState } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import InboxEmptyState from "./InboxEmptyState";

// Corrected message type 
type Message = {
  id: string;
  content: string;
  sender: "user" | "agent";
  timestamp: string;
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
  const [messages, setMessages] = useState<Message[]>([]);

  // Demo messages - fix the useState hook to have just one argument
  useState(() => {
    if (conversation) {
      // Initialize with some demo messages
      setMessages([
        {
          id: "1",
          content: "Hello, I need help with my account.",
          sender: "user",
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: "2",
          content: "Hi there! I'd be happy to help with your account. What seems to be the issue?",
          sender: "agent",
          timestamp: new Date(Date.now() - 3500000).toISOString(),
        },
        {
          id: "3",
          content: "I can't reset my password. The reset link isn't being sent to my email.",
          sender: "user",
          timestamp: new Date(Date.now() - 3400000).toISOString(),
        },
        {
          id: "4",
          content: "I'm sorry to hear that. Let me check your account. Could you please confirm your email address?",
          sender: "agent",
          timestamp: new Date(Date.now() - 3300000).toISOString(),
        },
      ]);
    }
  }, [conversation]);

  const handleSendMessage = () => {
    if (newMessage.trim() && conversation) {
      // Add user message
      const userMessage: Message = {
        id: Date.now().toString(),
        content: newMessage,
        sender: "user",
        timestamp: new Date().toISOString(),
      };
      
      setMessages((prev) => [...prev, userMessage]);
      setNewMessage("");
      
      // Simulate agent response after a short delay
      setTimeout(() => {
        const agentMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: "Thank you for your message. I'll look into this for you right away.",
          sender: "agent",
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
          {messages.map((message) => (
            <div 
              key={message.id}
              className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div 
                className={`rounded-lg px-4 py-2 max-w-[80%] ${
                  message.sender === "user" 
                    ? "bg-primary text-primary-foreground ml-auto" 
                    : "bg-muted"
                }`}
              >
                <p>{message.content}</p>
                <p className="text-xs opacity-70 mt-1">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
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
