import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

// Validate environment variables and create client only if they exist
let supabase: any = null;
if (supabaseUrl && supabaseServiceKey) {
  supabase = createClient(supabaseUrl, supabaseServiceKey);
} else {
  console.warn("Missing Supabase credentials (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY), system prompts will use fallback values");
}

export interface SystemPrompt {
  key: string;
  title: string;
  content: string;
  description?: string;
  is_active: boolean;
}

/**
 * Fetch all active system prompts from the database
 */
export async function getSystemPrompts(): Promise<Record<string, string>> {
  // If no Supabase client available, use fallback immediately
  if (!supabase) {
    console.warn("No Supabase client available, using fallback system prompts");
    return getFallbackSystemPrompts();
  }

  try {
    const { data, error } = await supabase
      .from("system_prompts")
      .select("key, content")
      .eq("is_active", true);

    if (error) {
      console.error("Error fetching system prompts:", error);
      // Return fallback hardcoded values if database fails
      return getFallbackSystemPrompts();
    }

    // Check if the table is empty
    if (!data || data.length === 0) {
      console.warn("No active system prompts found – falling back to defaults");
      return getFallbackSystemPrompts();
    }

    // Convert array to key-value object
    const prompts: Record<string, string> = {};
    data.forEach((prompt) => {
      prompts[prompt.key] = prompt.content;
    });

    return prompts;
  } catch (error) {
    console.error("Failed to fetch system prompts:", error);
    return getFallbackSystemPrompts();
  }
}

/**
 * Fallback hardcoded system prompts in case database is unavailable
 */
function getFallbackSystemPrompts(): Record<string, string> {
  return {
    default_system_prompt: "You are a helpful AI assistant. Follow all instructions carefully and provide accurate, helpful responses.",
    form_field_instructions: `IMPORTANT INSTRUCTIONS FOR INFORMATION COLLECTION:

1. Ask for ONE FIELD AT A TIME in a natural, conversational way
2. Never ask multiple questions at once
3. Wait for the user to respond to each question before asking the next one
4. Double-check answers and ask follow-up questions if responses are vague
5. Build on the user's previous answers to make the conversation feel natural
6. Keep the tone friendly and avoid overwhelming the user
7. Make sure to collect ALL REQUIRED form fields - do not end the conversation until all required fields have been collected
8. Pay attention to any specific instructions within each field description that tell you when or if to ask certain questions
9. If a field is marked as optional and the context suggests it isn't relevant, you may skip it`,
    formatting_instructions: `FORMAT YOUR ANSWERS AS FOLLOWS
Text Structure:

Keep paragraphs short (3-4 sentences max)
Use markdown formatting for structure (not HTML tags)
- Use double newlines between paragraphs
- Use * or - for bullet points
- Use bold/italic markdown for emphasis (**bold**, *italic*)
Break up long text for better readability

Follow-up Suggestions - USE ONLY IN THESE SPECIFIC CASES:
1. When asking yes/no questions: <f>Yes</f> <f>No</f>
2. When asking for ratings (scale from 1-5): <f>1</f> <f>2</f> <f>3</f> <f>4</f> <f>5</f>
3. When offering multiple choice options: <f>Option A</f> <f>Option B</f> etc.
4. When offering pre-defined response options to guide the user

Format: <f>text</f> at the end of responses
Keep short (1-5 words) from user's perspective

Do NOT feel obligated to add follow-up suggestions to every response - only use them when offering specific options or choices.

Apply these formatting naturally without explaining the formats.`,
    conversation_closing_instructions: "When the conversation has reached its natural conclusion, add the text '<b>Submit & Close</b>' at the end of your message. This will display a button for the user to close the conversation. Do not add follow-up suggestions in the same message where you include this closing button.",
    knowledge_base_instructions: `KNOWLEDGE BASE ACCESS: You have access to a comprehensive knowledge base containing company documents, policies, procedures, product information, and training materials.

When users ask questions:
- Use your file search capabilities to find relevant information from the knowledge base
- Provide accurate, detailed answers based on the available documents
- Do NOT mention that you have access to uploaded files or documents
- Do NOT thank users for uploading files unless they explicitly mention uploading something
- Answer questions naturally as if the information is part of your general knowledge
- If you reference specific information, present it confidently without saying "I found this in your documents" or similar phrases`
  };
} 