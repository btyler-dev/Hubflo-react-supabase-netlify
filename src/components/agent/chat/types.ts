export type ChatMessage = {
  type: "user" | "agent" | "system";
  content: string;
  timestamp: string;
  requiresUserInfo?: boolean;
  rawContent?: string;
};

export type AgentChatUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  is_anonymous: boolean;
  created_at?: string;
  updated_at?: string;
  pre_session_fields?: Record<string, any> | null;
};

export type ConversationState = "open" | "completed";

export const AUTO_CLOSE_TIMEOUT_MINUTES = 10;

export interface ThankYouScreenProps {
  message: string;
  brandColor: string;
  textColor?: string;
  onStartNew: () => void;
  onResumeConversation?: () => void;
}

export interface LegalDisclaimerProps {
  disclaimer: string | null;
  brandColor: string;
}
