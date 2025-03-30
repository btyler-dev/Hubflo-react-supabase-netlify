
export type ChatMessage = {
  type: 'user' | 'agent' | 'system';
  content: string;
  timestamp: string;
  rawContent?: string;
};

export type AgentPreviewProps = {
  agent: any;
  organization?: any;
  isPublic?: boolean;
  onError?: (message: string) => void;
  brandColor?: string;
  hideHeader?: boolean;
};

export type ChatState = {
  message: string;
  setMessage: (message: string) => void;
  chatMessages: ChatMessage[];
  isLoading: boolean;
  conversationId: string | null;
  canResetConversation: boolean;
  handleSendMessage: (message: string) => Promise<void>;
  handleResetConversation: () => Promise<void>;
};

export type ConversationData = {
  id: string;
  messages?: {
    id: string;
    content: string;
    role: 'user' | 'assistant';
    created_at: string;
    openai_message_id?: string;
  }[];
};
