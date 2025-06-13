/**
 * Message builder service for constructing system messages
 */
import {
  Agent,
  AgentChatUser,
  Behavior,
  FormField,
  AgentLink,
} from "./types.ts";
import { formatUserInformation } from "./user-formatter.ts";
import { isWebSearchEnabled } from "./openai-service.ts";
import { getSystemPrompts } from "./system-prompts.ts";

// Scheduling types for backend
interface SchedulingSkillConfig {
  enabled: boolean;
  booking_type: "Calendly" | "Manual";
  scheduling_link?: string;
  instructions?: string;
}

// Helper function to safely parse skills_scheduling from Json
function parseSchedulingConfig(jsonData: any): SchedulingSkillConfig | null {
  if (!jsonData) return null;

  let parsedData = jsonData;

  // If it's a string, try to parse it as JSON
  if (typeof jsonData === "string") {
    try {
      parsedData = JSON.parse(jsonData);
    } catch (error) {
      console.error("Failed to parse scheduling config JSON:", error);
      return null;
    }
  }

  // Validate required fields
  if (
    typeof parsedData !== "object" ||
    typeof parsedData.enabled !== "boolean" ||
    (parsedData.booking_type !== "Calendly" &&
      parsedData.booking_type !== "Manual")
  ) {
    return null;
  }

  // Validate optional fields if present
  if (
    parsedData.scheduling_link !== undefined &&
    typeof parsedData.scheduling_link !== "string"
  ) {
    return null;
  }

  if (
    parsedData.instructions !== undefined &&
    typeof parsedData.instructions !== "string"
  ) {
    return null;
  }

  // Validate that Calendly booking type has a scheduling link if enabled
  if (
    parsedData.enabled &&
    parsedData.booking_type === "Calendly" &&
    (!parsedData.scheduling_link || parsedData.scheduling_link.trim() === "")
  ) {
    console.warn(
      "Calendly booking type is enabled but scheduling_link is missing or empty",
    );
  }

  return {
    enabled: parsedData.enabled,
    booking_type: parsedData.booking_type,
    scheduling_link: parsedData.scheduling_link || undefined,
    instructions: parsedData.instructions || undefined,
  };
}

/**
 * Build OpenAI input with structured messages
 * This is the preferred approach for new implementations
 */
export async function buildOpenAIInput(
  agent: Agent,
  agentChatUser: AgentChatUser | null,
  formFields: FormField[],
  behaviors: Behavior[],
  lastUserMessage: { content: string },
  messages: { type: string; content: string }[],
  _isPublic: boolean = false,
): Promise<Array<Record<string, unknown>>> {
  const input: Array<Record<string, unknown>> = [];

  // Fetch system prompts from database
  let systemPrompts;
  try {
    systemPrompts = await getSystemPrompts();
  } catch (error) {
    console.error("Failed to fetch system prompts, using fallback:", error);
    // Use fallback hardcoded system prompts
    systemPrompts = {
      default_system_prompt:
        "You are a helpful AI assistant. Follow all instructions carefully and provide accurate, helpful responses.",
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
      conversation_closing_instructions:
        "When the conversation has reached its natural conclusion, add the text '<b>Submit & Close</b>' at the end of your message. This will display a button for the user to close the conversation. Do not add follow-up suggestions in the same message where you include this closing button.",
    };
  }

  // 1. DEFAULT SYSTEM PROMPT (Developer) - Sandwich technique start
  if (systemPrompts.default_system_prompt) {
    input.push({
      type: "message",
      role: "developer",
      content: systemPrompts.default_system_prompt,
    });
  }

  // 2. IDENTITY & USER CONTEXT (Developer)
  input.push({
    type: "message",
    role: "developer",
    content: `You're ${agent.name || "an AI assistant"}, you work for ${agent.organization?.name || agent.organizations?.name || "the organization"}.${agentChatUser ? `\n\n${formatUserInformation(agentChatUser)}` : ""}`,
  });

  // 3. AGENT INSTRUCTIONS (System)
  if (agent.instructions) {
    input.push({
      type: "message",
      role: "system",
      content: agent.instructions,
    });
  }

  // 3.1. AGENT RESTRICTIONS (System)
  if (agent.general_restrictions) {
    input.push({
      type: "message",
      role: "system",
      content: `##Restrictions: ${agent.general_restrictions}`,
    });
  }

  // 3.2. BEHAVIORS (System) - Only if they exist and are active
  if (behaviors && behaviors.length > 0) {
    // Filter to only include active behaviors
    const activeBehaviors = behaviors.filter(
      (behavior) => behavior.is_active !== false,
    );

    if (activeBehaviors.length > 0) {
      input.push({
        type: "message",
        role: "system",
        content:
          "BEHAVIORS:\n" +
          activeBehaviors
            .map(
              (behavior, index) =>
                `--- Behavior ${index + 1}: ${behavior.title} ---\n${behavior.description}${behavior.comment ? `\n(Note: ${behavior.comment})` : ""}`,
            )
            .join("\n\n"),
      });
    }
  }

  // 4. ORGANIZATION CONTEXT (Developer)
  const org = agent.organization || agent.organizations;
  if (org) {
    const orgContextParts: string[] = [];
    if (org.industry) orgContextParts.push(`Industry: ${org.industry}`);
    if (org.website) orgContextParts.push(`Website: ${org.website}`);
    if (org.phone || org.email) {
      const contacts: string[] = [];
      if (org.phone) contacts.push(org.phone);
      if (org.email) contacts.push(org.email);
      orgContextParts.push(`Contact information: ${contacts.join(", ")}`);
    }
    if (org.business_overview)
      orgContextParts.push(`Business overview: ${org.business_overview}`);
    if (org.services_overview)
      orgContextParts.push(`Services provided: ${org.services_overview}`);

    if (orgContextParts.length > 0) {
      input.push({
        type: "message",
        role: "developer",
        content: `About ${org.name} (who you work for): ${orgContextParts.join(" - ")}`,
      });
    }
  }

  // 5. FORM FIELDS (Developer) - Only if they exist
  if (formFields.length > 0) {
    // 5a. FORM FIELD INSTRUCTIONS (Developer)
    input.push({
      type: "message",
      role: "developer",
      content:
        systemPrompts.form_field_instructions ||
        "IMPORTANT INSTRUCTIONS FOR INFORMATION COLLECTION:\n\n1. Ask for ONE FIELD AT A TIME in a natural, conversational way\n2. Never ask multiple questions at once\n3. Wait for the user to respond to each question before asking the next one\n4. Double-check answers and ask follow-up questions if responses are vague\n5. Build on the user's previous answers to make the conversation feel natural\n6. Keep the tone friendly and avoid overwhelming the user\n7. Make sure to collect ALL REQUIRED form fields - do not end the conversation until all required fields have been collected\n8. Pay attention to any specific instructions within each field description that tell you when or if to ask certain questions\n9. If a field is marked as optional and the context suggests it isn't relevant, you may skip it",
    });

    // 5b. FORM FIELDS DATA (Developer)
    input.push({
      type: "message",
      role: "developer",
      content: `FORM FIELDS TO COLLECT:\n${formFields
        .map(
          (field, index) =>
            `${index + 1}. ${field.title}${field.is_required ? " (REQUIRED)" : " (Optional)"}: ${field.field_key || field.id}${field.instructions ? `\n   Instructions: ${field.instructions}` : ""}`,
        )
        .join(
          "\n",
        )}\n\nIMPORTANT: Collect all REQUIRED fields before ending the conversation.`,
    });
  }

  // 6. FORMATTING INSTRUCTIONS (Developer)
  input.push({
    type: "message",
    role: "developer",
    content:
      systemPrompts.formatting_instructions ||
      `FORMAT YOUR ANSWERS AS FOLLOWS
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
  });

  // 7. KNOWLEDGE BASE ACCESS (Developer) - Only if vector stores are available
  // Check if agent has vector stores available
  let hasVectorStores = false;
  if (agent.organization_id) {
    try {
      const { getAvailableVectorStores } = await import("./vector-service.ts");
      const vectorStoreIds = await getAvailableVectorStores(
        agent.id,
        agent.organization_id,
      );
      hasVectorStores = vectorStoreIds && vectorStoreIds.length > 0;
    } catch (error) {
      console.warn("Could not check vector stores:", error);
      hasVectorStores = false;
    }
  }

  if (hasVectorStores && systemPrompts.knowledge_base_instructions) {
    input.push({
      type: "message",
      role: "developer",
      content: systemPrompts.knowledge_base_instructions,
    });
  }

  // COMMENTED OUT - Section 5: TONE & LENGTH & RESTRICTIONS (Developer)
  // const toneOfVoice = agent.tone_of_voice;
  // const responseLength = agent.response_length;
  //
  // input.push({
  //   type: "message",
  //   role: "developer",
  //   content: `${toneOfVoice ? `TONE: ${agent.tone_of_voice_description || toneOfVoice}` : ""}${responseLength ? `\n\nLENGTH: ${agent.response_length_description || responseLength}` : ""}${agent.general_restrictions ? `\n\n${agent.general_restrictions}` : ""}`,
  // });

  // 8. SCHEDULING CAPABILITY (Developer)
  const schedulingConfig = parseSchedulingConfig(agent.skills_scheduling);
  const schedulingEnabled = schedulingConfig?.enabled ?? false;

  let schedulingInstruction = "";

  if (!schedulingEnabled) {
    schedulingInstruction =
      "SCHEDULING CAPABILITY: You do not have the ability to book a call or event for the user.";
  } else if (schedulingConfig && schedulingConfig.booking_type === "Calendly") {
    if (schedulingConfig.scheduling_link) {
      schedulingInstruction =
        "SCHEDULING CAPABILITY: If the user wants to schedule a call or appointment, you can give them access to our calendar, just include <calendly>Button text here</calendly>.";
      if (schedulingConfig.instructions) {
        schedulingInstruction += `\n\nImportant instructions: ${schedulingConfig.instructions}`;
      }
    } else {
      schedulingInstruction =
        "SCHEDULING CAPABILITY: Scheduling is enabled but not properly configured. Please contact the administrator.";
    }
  } else if (schedulingConfig && schedulingConfig.booking_type === "Manual") {
    schedulingInstruction =
      "SCHEDULING CAPABILITY: You can manually assist users to book an appointment or call, simply collect their availabilities, make sure to get a few slots.";
    if (schedulingConfig.instructions) {
      schedulingInstruction += `\n\nImportant instructions: ${schedulingConfig.instructions}`;
    }
  }

  input.push({
    type: "message",
    role: "developer",
    content: schedulingInstruction,
  });

  // 9. ORGANIZATION CONTEXT (System)
  const orgInstructions =
    agent.organizations?.general_instructions ||
    agent.organization?.general_instructions;

  input.push({
    type: "message",
    role: "system",
    content: orgInstructions || "",
  });

  // 10. WEB SEARCH INSTRUCTIONS (System) - Only if web search is enabled
  const organizationWebsite =
    agent.organization?.website || agent.organizations?.website || undefined;
  const webSearchInstructions = generateWebSearchInstructions(
    agent,
    organizationWebsite,
  );

  if (webSearchInstructions) {
    input.push({
      type: "message",
      role: "system",
      content: webSearchInstructions,
    });
  }

  // 11. BEHAVIORS (System) - Only if they exist and are active
  if (behaviors && behaviors.length > 0) {
    // Filter to only include active behaviors
    const activeBehaviors = behaviors.filter(
      (behavior) => behavior.is_active !== false,
    );

    if (activeBehaviors.length > 0) {
      input.push({
        type: "message",
        role: "system",
        content:
          "BEHAVIORS:\n" +
          activeBehaviors
            .map(
              (behavior, index) =>
                `--- Behavior ${index + 1}: ${behavior.title} ---\n${behavior.description}${behavior.comment ? `\n(Note: ${behavior.comment})` : ""}`,
            )
            .join("\n\n"),
      });
    }
  }

  // 12. DEFAULT SYSTEM PROMPT (Developer) - Sandwich technique end
  if (systemPrompts.default_system_prompt) {
    input.push({
      type: "message",
      role: "developer",
      content: systemPrompts.default_system_prompt,
    });
  }

  return input;
}

/**
 * Build a legacy system message (string format) with all context
 * This is maintained for compatibility, but the structured input is preferred
 */
export function buildLegacySystemMessage(
  agent: Agent,
  agentChatUser: AgentChatUser | null,
  behaviors: Behavior[],
): string {
  let systemMessage = "You are a helpful assistant.";

  // Add agent instructions if available
  if (agent.instructions) {
    systemMessage = agent.instructions;
  }

  // Add user context to the system message
  let userContextMessage = "";

  if (
    agentChatUser?.full_name ||
    agentChatUser?.email ||
    agentChatUser?.phone
  ) {
    userContextMessage += "\n\n### USER INFORMATION\n";
    userContextMessage +=
      "The user you are assisting has the following information:\n";

    if (agentChatUser?.full_name) {
      userContextMessage += `- Name: ${agentChatUser.full_name}\n`;
    }

    if (agentChatUser?.email) {
      userContextMessage += `- Email: ${agentChatUser.email}\n`;
    }

    if (agentChatUser?.phone) {
      userContextMessage += `- Phone: ${agentChatUser.phone}\n`;
    }

    userContextMessage +=
      "\nALWAYS use this information when addressing the user or personalizing responses. If they have a name, address them by name at the start of your first response.";
  }

  systemMessage += userContextMessage;

  // Add agent organization general instructions if available
  const orgInstructions =
    agent.organizations?.general_instructions ||
    agent.organization?.general_instructions;
  if (orgInstructions) {
    systemMessage += "\n\n" + orgInstructions;
  }

  // Add agent organization general restrictions if available
  const orgRestrictions =
    agent.organizations?.general_restrictions ||
    agent.organization?.general_restrictions;
  if (orgRestrictions) {
    systemMessage += "\n\n" + orgRestrictions;
  }

  // Add agent specific instructions
  if (agent.general_instructions) {
    systemMessage += "\n\n" + agent.general_instructions;
  }

  // Add agent specific restrictions
  if (agent.general_restrictions) {
    systemMessage += "\n\n" + agent.general_restrictions;
  }

  // Add web search instructions if enabled
  const organizationWebsite =
    agent.organization?.website || agent.organizations?.website || undefined;
  const webSearchInstructions = generateWebSearchInstructions(
    agent,
    organizationWebsite,
  );

  if (webSearchInstructions) {
    systemMessage += "\n\n" + webSearchInstructions;
  }

  // Add tone of voice instruction
  const toneOfVoice = agent.tone_of_voice;
  if (toneOfVoice) {
    // Get the detailed tone of voice description
    let toneDescription;

    if (agent.tone_of_voice_description) {
      toneDescription = agent.tone_of_voice_description;
    } else {
      // Fallback descriptions based on tone name
      const toneDescriptions = {
        Professional:
          "Use formal language, avoid casual expressions, maintain a business-appropriate tone at all times. Be respectful, precise, and thorough while avoiding humor or personal anecdotes.",
        Friendly:
          "Adopt a warm, approachable tone that balances professionalism with conversational friendliness. Use occasional light humor where appropriate and show empathy in responses. Aim to sound like a helpful colleague.",
        Casual:
          "Use relaxed, everyday language that feels conversational and informal. Feel free to use common expressions, contractions, and a more personal tone. Be friendly and relatable while remaining respectful.",
        Technical:
          "Employ precise terminology and detailed explanations. Prioritize accuracy and thoroughness over simplicity. Use industry-standard terms and concepts, and provide context for technical information.",
        Empathetic:
          "Focus on understanding and acknowledging user feelings. Use supportive language, validate concerns, and demonstrate active listening. Show compassion and patience in all interactions.",
      };
      toneDescription =
        toneDescriptions[toneOfVoice as keyof typeof toneDescriptions] ||
        `Use a ${toneOfVoice} tone of voice`;
    }

    systemMessage += `\n\n--- TONE OF VOICE ---\n${toneDescription}`;
  }

  // Add response length instruction
  const responseLength = agent.response_length;
  if (responseLength) {
    // Get the detailed response length description
    let lengthDescription;

    if (agent.response_length_description) {
      lengthDescription = agent.response_length_description;
    } else {
      // Fallback descriptions based on length name
      const lengthDescriptions = {
        Balanced:
          "Provide comprehensive answers that cover all necessary details while remaining concise. Aim for 2-3 paragraphs for complex questions, with bulleted lists where appropriate. Strike a balance between thoroughness and brevity.",
        Concise:
          "Keep responses brief and to the point. Use short paragraphs, focus only on the most essential information, and minimize examples unless specifically requested. Ideal for busy users who need quick answers.",
        Detailed:
          "Provide thorough, comprehensive responses that explore all aspects of a question. Include examples, context, and additional relevant information. Use multiple paragraphs, lists, and structured information where helpful.",
        Minimal:
          "Provide the shortest possible answers that still address the question. Use single sentences or very short paragraphs. Focus exclusively on answering exactly what was asked with no additional information.",
        Comprehensive:
          "Deliver exhaustive responses that cover every angle of a topic. Include detailed explanations, multiple examples, potential alternatives, and related considerations. Prioritize completeness over brevity.",
      };
      lengthDescription =
        lengthDescriptions[responseLength as keyof typeof lengthDescriptions] ||
        `Use ${responseLength} response length`;
    }

    systemMessage += `\n\n--- RESPONSE LENGTH ---\n${lengthDescription}`;
  }

  // Knowledge context is now handled via vector store and file search tool

  // Add behaviors if available
  if (behaviors && behaviors.length > 0) {
    // Filter to only include active behaviors
    const activeBehaviors = behaviors.filter(
      (behavior) => behavior.is_active !== false,
    );

    if (activeBehaviors.length > 0) {
      systemMessage += "\n\nHere are some behaviors you should follow:\n";
      activeBehaviors.forEach((behavior, index) => {
        systemMessage += `\n--- Behavior ${index + 1}: ${behavior.title} ---\n`;
        systemMessage += `${behavior.description}\n`;
        if (behavior.comment) {
          systemMessage += `(Note: ${behavior.comment})\n`;
        }
      });
    }
  }

  // Add the database structure note
  systemMessage +=
    "\n\n--- DATABASE STRUCTURE NOTE ---\n" +
    "When this conversation is saved to the database, your messages will be stored with sender_type='ai' " +
    "and user messages with sender_type='user'. When the conversation is completed, a separate process will " +
    "extract the form fields information and store it for further processing. This extraction process " +
    "relies on your clear, consistent responses to user queries.";

  // Web search and file instructions
  systemMessage +=
    "\n\nDo **not** thank the user for uploading files unless the user explicitly says they just uploaded something.";

  systemMessage +=
    "\nYou must **not mention, hint at, or acknowledge** that you have access to uploaded files or documents unless the user directly refers to a specific file. If you need information from documents, call the file_search tool silently and cite the source without saying you 'see the upload'.";

  return systemMessage;
}

/**
 * Generate web search instructions based on agent settings
 */
export function generateWebSearchInstructions(
  agent: Agent,
  organizationWebsite: string | undefined,
): string {
  if (!isWebSearchEnabled(agent.allow_web_search)) {
    return "";
  }

  const instructions: string[] = ["Web Search Instructions:"];
  const webSearchSettings =
    typeof agent.allow_web_search === "string"
      ? {
          google_search: true,
          company_website: false,
          links: [],
          selected_links: [],
          web_search_instructions: undefined,
        }
      : (agent.allow_web_search as any); // Use any to handle potential missing properties

  // Google search logic
  if (webSearchSettings.google_search) {
    instructions.push(
      "you can browse the internet to answer the user's query if necessary",
    );
  } else {
    instructions.push(
      "You should never browse the entire internet, only browse the websites provided if provided and if necessary.",
    );
  }

  // Company website
  if (webSearchSettings.company_website) {
    if (organizationWebsite) {
      instructions.push(
        `You can browse our company website to answer the user's query: ${organizationWebsite}`,
      );
    } else {
      instructions.push(
        "The company website URL is not configured, so skip company-site browsing.",
      );
    }
  }

  // Links in new format
  if (webSearchSettings.links && webSearchSettings.links.length > 0) {
    const linksList = webSearchSettings.links
      .map((link: AgentLink) => link.url)
      .join(", ");
    instructions.push(
      `You can browse these websites to answer the user's query: ${linksList}`,
    );

    // Add detailed link information
    instructions.push("\nDetailed website information:");
    webSearchSettings.links.forEach((link: AgentLink, index: number) => {
      let linkInfo = `${index + 1}. ${link.title} (${link.url})`;

      if (link.description) {
        linkInfo += `\n   Description: ${link.description}`;
      }

      if (link.ai_instructions) {
        linkInfo += `\n   INSTRUCTIONS: ${link.ai_instructions}`;
      }

      instructions.push(linkInfo);
    });
  }
  // Legacy selected_links
  else if (
    webSearchSettings.selected_links &&
    webSearchSettings.selected_links.length > 0
  ) {
    const linksList = webSearchSettings.selected_links.join(", ");
    instructions.push(
      `You can browse these websites to answer the user's query: ${linksList}`,
    );

    instructions.push("\nAdditional websites you can access:");
    webSearchSettings.selected_links.forEach((url: string, index: number) => {
      instructions.push(`${index + 1}. ${url}`);
    });
  }

  // Custom web search instructions
  if (webSearchSettings.web_search_instructions) {
    instructions.push(
      `Important instructions on how to use web search tool: ${webSearchSettings.web_search_instructions}`,
    );
  }

  return instructions.join("\n\n");
}
