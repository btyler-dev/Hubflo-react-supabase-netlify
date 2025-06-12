import * as logger from "./logger.ts";
import { z } from "zod";
import { getSystemPrompts } from "../../chat-with-agent/lib/system-prompts.ts";

const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
const conversationAnalysisSchema = z.object({
  priority: z.enum([
    "low",
    "medium",
    "high",
    "urgent"
  ]).default("low"),
  next_step: z.string().nullable(),
  intent: z.string().nullable(),
  summary: z.string().nullable(),
  tags: z.array(z.string()).default([]),
  sentiment: z.enum([
    "positive",
    "neutral",
    "negative",
    "unknown"
  ]).default("unknown"),
  user_type: z.enum([
    "lead",
    "client",
    "unknown"
  ]).default("unknown"),
  estimated_time_saved: z.number().int().min(0).nullable(),
  status: z.enum([
    "open",
    "action_required",
    "in_progress",
    "closed",
    "archived"
  ]).nullable()
});
/**
 * OpenAI JSON Schema for conversation analysis
 */ const conversationAnalysisOpenAISchema = {
  type: "object",
  properties: {
    priority: {
      type: [
        "string",
        "null"
      ],
      enum: [
        "low",
        "medium",
        "high",
        "urgent",
        null
      ],
      description: "Priority level based on urgency and importance (default: null)"
    },
    next_step: {
      type: [
        "string",
        "null"
      ],
      description: "Recommended next action or step. Can be null if no clear action needed."
    },
    intent: {
      type: [
        "string",
        "null"
      ],
      description: "Primary intent or goal of the user. Can be null if unclear."
    },
    summary: {
      type: [
        "string",
        "null"
      ],
      description: "Concise summary of conversation content. Can be null if no substantial content."
    },
    tags: {
      type: "array",
      items: {
        type: "string"
      },
      description: "Relevant business tags for categorization"
    },
    sentiment: {
      type: [
        "string",
        "null"
      ],
      enum: [
        "positive",
        "neutral",
        "negative",
        "unknown",
        null
      ],
      description: "Overall emotional tone of the user (default: null)"
    },
    user_type: {
      type: [
        "string",
        "null"
      ],
      enum: [
        "lead",
        "client",
        "unknown",
        null
      ],
      description: "Type of user based on conversation context (default: null)"
    },
    estimated_time_saved: {
      type: [
        "integer",
        "null"
      ],
      minimum: 0,
      description: "Estimated time saved for the user in minutes. Can be null if not applicable."
    },
    status: {
      type: [
        "string",
        "null"
      ],
      enum: [
        "open",
        "action_required",
        "in_progress",
        "closed",
        "archived",
        null
      ],
      description: "Business workflow status. Use 'action_required' for urgent follow-ups, 'archived' for irrelevant/test conversations, or null for normal conversations (defaults to 'open')."
    }
  },
  required: [
    "priority",
    "next_step",
    "intent",
    "summary",
    "tags",
    "sentiment",
    "user_type",
    "estimated_time_saved",
    "status"
  ],
  additionalProperties: false
};
/**
 * Build system prompt for conversation analysis
 */
async function buildAnalysisPrompt() {
  const systemPrompts = await getSystemPrompts();
  
  return systemPrompts.conversation_analysis_instructions || 
    `You are an expert conversation analyst. Analyze the provided conversation and extract key insights.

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

Be conservative with your assessments. When in doubt, use null values or lower confidence ratings.`;
}
/**
 * Analyze conversation to extract summary and analytics
 */ export async function analyzeConversation(messages) {
  try {
    logger.info("Starting conversation analysis with Structured Outputs", "CONVERSATION_ANALYSIS");
    if (messages.length === 0) {
      logger.info("No messages to analyze", "CONVERSATION_ANALYSIS");
      return {
        analytics: {
          priority: null,
          next_step: null,
          intent: null,
          summary: null,
          tags: [],
          sentiment: null,
          user_type: null,
          estimated_time_saved: null,
          status: null
        },
        success: true
      };
    }
    const systemMessage = await buildAnalysisPrompt();
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini-2025-04-14",
        temperature: 0.2,
        input: [
          {
            type: "message",
            role: "developer",
            content: systemMessage
          },
          ...messages.map((msg)=>({
              type: "message",
              role: msg.role,
              content: msg.content
            }))
        ],
        text: {
          format: {
            type: "json_schema",
            name: "conversation_analytics",
            description: "Analytics and insights extracted from conversation",
            schema: conversationAnalysisOpenAISchema,
            strict: true
          }
        }
      })
    });
    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`OpenAI API error during analysis: ${errorText}`, "CONVERSATION_ANALYSIS");
      throw new Error(`OpenAI API error: ${errorText}`);
    }
    const data = await response.json();
    logger.info("Received response from OpenAI for conversation analysis", "CONVERSATION_ANALYSIS");
    // Extract the structured JSON response
    const assistantMessage = data.output?.find((item)=>item.type === "message" && item.role === "assistant");
    if (!assistantMessage) {
      throw new Error("No assistant message in OpenAI response");
    }
    const textContent = assistantMessage.content?.find((content)=>content.type === "output_text");
    if (!textContent?.text) {
      throw new Error("No text content in assistant message");
    }
    let analytics;
    try {
      analytics = JSON.parse(textContent.text);
      logger.info("Successfully analyzed conversation", "CONVERSATION_ANALYSIS", {
        priority: analytics.priority,
        sentiment: analytics.sentiment,
        tagsCount: analytics.tags.length
      });
    } catch (parseError) {
      logger.error("Failed to parse analysis response as JSON", "CONVERSATION_ANALYSIS", parseError);
      throw new Error("Failed to parse analysis response");
    }
    return {
      analytics,
      success: true
    };
  } catch (error) {
    logger.error("Conversation analysis failed", "CONVERSATION_ANALYSIS", error);
    // Return default analytics on failure
    return {
      analytics: {
        priority: null,
        next_step: null,
        intent: null,
        summary: null,
        tags: [],
        sentiment: null,
        user_type: null,
        estimated_time_saved: null,
        status: null
      },
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
