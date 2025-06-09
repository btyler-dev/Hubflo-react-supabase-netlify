/**
 * Types for the extract-form-fields Edge Function
 */

// Request body type
export interface RequestBody {
  conversationId: string;
  agentId?: string;
}

// Response type
export interface ExtractResponse {
  success: boolean;
  extractedFields?: Record<string, unknown>;
  storedValues?: Record<string, unknown>[];
  summary?: string;
  discoveredValues?: Record<string, string>;
  error?: string;
}

// Form field type from database
export interface FormField {
  id: string;
  agent_id: string;
  title: string;
  instructions?: string;
  field_type: string;
  answer_type: string;
  field_key?: string;
  is_required: boolean;
  options?: string[] | null;
  position: number;
  created_at: string;
  updated_at: string;
}

// Message type from database
export interface Message {
  id: string;
  conversation_id: string;
  content: string;
  sender_type: "user" | "ai" | "system";
  created_at: string;
  updated_at: string;
}

// Formatted message for OpenAI
export interface FormattedMessage {
  role: "user" | "assistant" | "system" | "developer";
  content: string;
}

// Structure for storing field values in database
export interface FieldValue {
  conversation_id: string;
  field_id: string;
  value: string;
  created_at: string;
  updated_at: string;
}

// Structure for storing discovered values in database
export interface DiscoveredValue {
  conversation_id: string;
  key_name: string;
  value: string;
  created_at: string;
  updated_at: string;
}

// OpenAI response type for text generation
export interface OpenAIResponse {
  id: string;
  output: Array<{
    type: string;
    role: string;
    content?: Array<{
      type: string;
      text?: string;
    }>;
  }>;
}

export interface ConversationAnalytics {
  priority: "low" | "medium" | "high" | "urgent" | null;
  next_step: string | null;
  intent: string | null;
  summary: string | null;
  tags: string[];
  sentiment: "positive" | "neutral" | "negative" | "unknown" | null;
  user_type: "lead" | "client" | "unknown" | null;
  estimated_time_saved: number | null; // minutes
  status: "open" | "action_required" | "in_progress" | "closed" | "archived" | null;
}

export interface ExtractionResult {
  extractedFields: Record<string, unknown>;
  success: boolean;
  error?: string;
}

export interface ConversationAnalysisResult {
  analytics: ConversationAnalytics;
  success: boolean;
  error?: string;
}

export interface CompleteExtractionResult {
  formFields: ExtractionResult;
  conversationAnalytics: ConversationAnalysisResult;
  overallSuccess: boolean;
}
