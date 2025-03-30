
export type ChatMessage = {
  type: 'user' | 'agent';
  content: string;
  timestamp: string;
  requiresUserInfo?: boolean;
};

export type AgentChatUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  is_anonymous: boolean;
  created_at?: string;
  updated_at?: string;
};
