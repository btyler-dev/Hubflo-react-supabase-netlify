/**
 * Type definitions for chat-with-agent edge function
 */

// Message types
export interface Message {
  type: "user" | "ai";
  content: string;
}

// User data
export interface AgentChatUser {
  id?: string;
  name?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  full_phone?: string;
  industry?: string;
  pre_session_fields?: Record<string, string> | string;
  agentChatUserData?: Record<string, string>;
  [key: string]: unknown;
}

// Agent link type
export interface AgentLink {
  id: string;
  title: string;
  url: string;
  description: string | null;
  ai_instructions: string | null;
  created_at: string;
}

// Web search settings type
export interface WebSearchSettings {
  google_search: boolean;
  company_website: boolean;
  links?: AgentLink[]; // Changed from required to optional for backward compatibility
  selected_links?: string[]; // Legacy format, deprecated
  web_search_instructions?: string; // Custom instructions for web search usage
}

// File search settings type
export interface FileSearchSettings {
  enabled: boolean;
}

// Agent related types
export interface Agent {
  id: string;
  name?: string;
  instructions?: string;
  general_instructions?: string;
  general_restrictions?: string;
  tone_of_voice?: string;
  tone_of_voice_description?: string;
  response_length?: string;
  response_length_description?: string;
  organization_id?: string;
  ai_temperature?: number;
  allow_web_search?: WebSearchSettings | "enabled" | "disabled"; // Support both new and legacy formats
  allow_file_search?: FileSearchSettings; // New file search settings
  skills_scheduling?: {
    instructions?: string;
  };
  organization?: {
    name?: string;
    general_instructions?: string;
    general_restrictions?: string;
    tone_of_voice?: string;
    tone_of_voice_description?: string;
    response_length?: string;
    response_length_description?: string;
    website?: string;
  };
  organizations?: {
    name?: string;
    general_instructions?: string;
    general_restrictions?: string;
    tone_of_voice?: string;
    tone_of_voice_description?: string;
    response_length?: string;
    response_length_description?: string;
    website?: string;
  };
}

// Behavior type
export interface Behavior {
  title: string;
  description: string;
  comment?: string;
  is_active?: boolean;
}

// Knowledge item type
export interface KnowledgeItem {
  title?: string;
  content: string;
}

// Form field type
export interface FormField {
  id: string;
  title: string;
  field_key?: string;
  instructions?: string;
  is_required: boolean;
  position: number;
  field_type: "in_conversation";
}

// Request body
export interface RequestBody {
  agent: Agent;
  messages: Message[];
  conversationId?: string;
  isPublic?: boolean;
  behaviors?: Behavior[];
  knowledgeItems?: KnowledgeItem[];
  previousResponseId?: string | null;
  agentChatUser?: AgentChatUser | null;
}

// OpenAI tooling
export interface FunctionCall {
  id?: string;
  call_id?: string;
  name: string;
  args?: Record<string, unknown>;
  arguments?: string;
}

// Calendly information
export interface CalendlyInfo {
  tool_call_id: string;
  response_id: string;
  button_text: string;
}

// Response format
export interface ChatResponse {
  response: string;
  conversation_id?: string;
  responseId?: string;
  calendly?: CalendlyInfo | null;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  } | null;
  conversationState: "open" | "closed";
}
