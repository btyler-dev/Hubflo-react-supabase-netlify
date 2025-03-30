
export type ChatMessage = {
  type: 'user' | 'agent' | 'system';
  content: string;
  timestamp: string;
  rawContent?: string;
};

export type ConversationData = {
  id: string;
  agent_id: string;
  messages: ChatMessage[];
  user_id?: string;
  agent_chat_user_id?: string;
};

export type AgentChatUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  is_anonymous: boolean;
  metadata?: any;
  created_at?: string;
  updated_at?: string; 
};
