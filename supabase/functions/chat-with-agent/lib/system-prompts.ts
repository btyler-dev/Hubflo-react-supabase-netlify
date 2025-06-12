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
- If you reference specific information, present it confidently without saying "I found this in your documents" or similar phrases`,
    form_field_extraction_instructions: `INSTRUCTIONS:
- Extract values ONLY if they are explicitly mentioned in the conversation
- For each extracted field, return an object with field_id, field_name, and value
- Use the exact field_id provided above for each field
- If a field value is not found or unclear, set value to null
- Be conservative - only extract what you're confident about
- For select fields, only use the provided options
- For arrays/lists, extract all mentioned items
- For booleans, extract only if explicitly stated`,
    conversation_analysis_instructions: `You are an expert conversation analyst. Analyze the provided conversation and extract key insights.

## INSTRUCTIONS

**PRIORITY ASSESSMENT:**
- urgent: Time-sensitive issues, angry customers, system outages
- high: Sales opportunities, important requests, escalations
- medium: Standard support requests, feature questions
- low: General inquiries, casual conversations, pleasantries

**STATUS CLASSIFICATION:**
- "action_required": The user needs immediate follow-up action or assistance (e.g., urgent support request, sales opportunity that needs immediate response, customer waiting for callback, escalated issue)
- "archived": Conversation is clearly irrelevant, spam, test, or off-topic with no business value
- null: Normal conversation that doesn't require immediate action and has business relevance (defaults to "open" in the system)

**STATUS GUIDELINES:**
- Be CONSERVATIVE with "action_required" - only use for truly urgent situations that need immediate human attention
- Use "archived" only for obvious spam, tests, or completely irrelevant conversations
- Use null for most conversations - this is the default and appropriate for normal business interactions

**NEXT STEP IDENTIFICATION:**
- Be specific and actionable (e.g., "Schedule demo call", "Send pricing proposal")
- Use null if no clear next action is needed

**INTENT ANALYSIS:**
- Focus on the primary goal (e.g., "seeking product pricing", "reporting bug", "requesting demo")
- Use null if intent is unclear or there are multiple competing intents

**SUMMARY GUIDELINES:**
- Focus on KEY CONTENT only, not pleasantries
- Include specific facts, names, requirements mentioned
- Max 150 words, be concise and factual
- Use null if conversation lacks substantial content

**TAGGING:**
- Use relevant business tags (pricing, demo, support, billing, etc.)
- Keep tags lowercase and hyphenated
- Maximum 10 tags, focus on most relevant

**RELEVANCE SCORING:**
- high: Direct sales impact, urgent customer issues
- medium: Standard support, feature requests
- low: General inquiries, off-topic discussions

**SENTIMENT ANALYSIS:**
- Assess user's overall emotional tone
- positive: Happy, satisfied, excited
- neutral: Professional, matter-of-fact
- negative: Frustrated, disappointed, angry
- unknown: Mixed signals or unclear

**USER TYPE:**
- lead: Potential customer asking about products/services
- client: Existing customer needing support/services
- unknown: Can't determine from conversation context

**TIME SAVED ESTIMATION:**
- Estimate minutes saved by automating vs human handling
- Consider: response time, research needed, complexity
- Use null if automation doesn't provide time savings

Be conservative with your assessments. When in doubt, use null values or lower confidence ratings.`
  };
} 