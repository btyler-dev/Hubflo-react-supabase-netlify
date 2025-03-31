
export type ChatMessageType = 'user' | 'agent' | 'system' | 'typing';

export interface ChatMessage {
  id?: string;
  type: ChatMessageType;
  content: string;
  timestamp: string;
  rawContent?: string;
}

export interface AgentChatUser {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  is_anonymous?: boolean;
  created_at?: string;
}
