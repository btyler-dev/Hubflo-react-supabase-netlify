
import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import InboxLayout from "@/components/inbox/InboxLayout";
import ConversationList from "@/components/inbox/ConversationList";
import ConversationDetails from "@/components/inbox/ConversationDetails";

// Mock data for conversations across all agents
const mockConversations = [
  {
    id: "conv1",
    agent_id: "agent1",
    agent_name: "Support Bot",
    last_message: "Thanks for contacting us. How can I help you today?",
    last_message_at: "2023-06-15T10:30:00Z",
    message_count: 12,
    user_name: "John Doe",
    user_email: "john@example.com"
  },
  {
    id: "conv2",
    agent_id: "agent2",
    agent_name: "Sales Assistant",
    last_message: "I'd be happy to provide more information about our premium plan.",
    last_message_at: "2023-06-14T15:45:00Z",
    message_count: 8,
    user_name: "Sarah Smith",
    user_email: "sarah@example.com"
  },
  {
    id: "conv3",
    agent_id: "agent3",
    agent_name: "Technical Support",
    last_message: "Have you tried clearing your browser cache?",
    last_message_at: "2023-06-13T09:15:00Z",
    message_count: 15,
    user_name: "Michael Johnson",
    user_email: "michael@example.com"
  },
  {
    id: "conv4",
    agent_id: "agent1",
    agent_name: "Support Bot",
    last_message: "Your ticket has been updated. You can check the status anytime.",
    last_message_at: "2023-06-12T14:20:00Z",
    message_count: 5,
    user_name: "Emily Davis",
    user_email: "emily@example.com"
  }
];

const Inbox = () => {
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Filter conversations based on search term
  const filteredConversations = mockConversations.filter(
    (conv) =>
      conv.agent_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.last_message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <MainLayout>
      <InboxLayout
        conversationList={
          <ConversationList
            conversations={filteredConversations}
            selectedId={selectedConversation?.id}
            onSelect={setSelectedConversation}
            onSearch={setSearchTerm}
          />
        }
        conversationDetails={
          <ConversationDetails conversation={selectedConversation} />
        }
      />
    </MainLayout>
  );
};

export default Inbox;
