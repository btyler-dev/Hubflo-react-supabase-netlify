import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

/**
 * Formats user information as a clean string with only non-empty fields
 * @param user The agent chat user object with potential custom fields
 * @returns Formatted string "User information: name=xxxx email=xxxx custom_field=xxx"
 */
function formatUserInformation(user: any): string {
  if (!user) return "";
  
  // For debugging - log the entire user object structure
  console.log("[USER-INFO-DEBUG] Original user object JSON string:", JSON.stringify(user, null, 2));
  console.log("[USER-INFO-DEBUG] Object keys at root level:", Object.keys(user));
  
  // Start with the base string
  let result = "User information:";
  let hasAnyField = false;
  
  // Add standard fields if they exist - handle different possible field names
  // Name could be name or full_name
  const userName = user.name || user.full_name;
  if (userName && userName.trim()) {
    result += ` name=${userName.trim()}`;
    hasAnyField = true;
  }
  
  // Email
  if (user.email && user.email.trim()) {
    result += ` email=${user.email.trim()}`;
    hasAnyField = true;
  }
  
  // Phone - check multiple possible locations
  // Could be in: user.phone, user.full_phone, or user.agentChatUserData?.phone
  const userPhone = user.phone || user.full_phone || 
                    (user.agentChatUserData && user.agentChatUserData.phone);
  
  if (userPhone && String(userPhone).trim()) {
    result += ` phone=${String(userPhone).trim()}`;
    hasAnyField = true;
    console.log("[USER-INFO-DEBUG] Found phone number:", userPhone);
  } else {
    console.log("[USER-INFO-DEBUG] No phone number found. Checked properties:",
      {
        "user.phone": user.phone,
        "user.full_phone": user.full_phone,
        "user.agentChatUserData?.phone": user.agentChatUserData?.phone
      }
    );
  }
  
  // Handle pre-session fields
  // Log pre_session_fields for debugging
  console.log("[USER-INFO-DEBUG] pre_session_fields property value:", user.pre_session_fields);
  console.log("[USER-INFO-DEBUG] Type of pre_session_fields:", typeof user.pre_session_fields);
  if (user.pre_session_fields !== undefined) {
    if (typeof user.pre_session_fields === 'string') {
      try {
        // Try to parse if it's a JSON string
        const parsed = JSON.parse(user.pre_session_fields);
        console.log("[USER-INFO-DEBUG] Parsed pre_session_fields from string:", parsed);
        user.pre_session_fields = parsed;
      } catch (e) {
        console.log("[USER-INFO-DEBUG] Failed to parse pre_session_fields as JSON string:", e);
      }
    }
  }
  
  // First check pre_session_fields object
  if (user.pre_session_fields && typeof user.pre_session_fields === 'object') {
    Object.entries(user.pre_session_fields).forEach(([key, value]) => {
      if (value && String(value).trim()) {
        result += ` ${key}=${String(value).trim()}`;
        hasAnyField = true;
        console.log(`[USER-INFO-DEBUG] Added pre_session field: ${key}=${value}`);
      }
    });
  }
  
  // Check if we need to look for agentChatUserData
  if (user.agentChatUserData && typeof user.agentChatUserData === 'object') {
    console.log("[USER-INFO-DEBUG] Found agentChatUserData:", JSON.stringify(user.agentChatUserData));
    
    // Process custom fields from agentChatUserData
    Object.entries(user.agentChatUserData).forEach(([key, value]) => {
      // Skip standard fields we've already processed
      if (!['name', 'email', 'phone'].includes(key) && value && String(value).trim()) {
        result += ` ${key}=${String(value).trim()}`;
        hasAnyField = true;
        console.log(`[USER-INFO-DEBUG] Added field from agentChatUserData: ${key}=${value}`);
      }
    });
  }
  
  // Check for industry field specifically (could be in various locations)
  const industry = user.industry || user.pre_session_fields?.industry || user.agentChatUserData?.industry;
  if (industry && String(industry).trim() && !result.includes('industry=')) {
    result += ` industry=${String(industry).trim()}`;
    hasAnyField = true;
    console.log(`[USER-INFO-DEBUG] Added industry field: ${industry}`);
  }
  
  // Then check for any other properties directly on user that might be custom fields
  // Skip standard fields and common technical properties
  const standardFields = ['id', 'name', 'full_name', 'email', 'phone', 'full_phone', 
                          'pre_session_fields', 'created_at', 'updated_at', 'is_anonymous',
                          'agentChatUserData', 'industry'];
  
  Object.entries(user).forEach(([key, value]) => {
    if (!standardFields.includes(key) && !key.startsWith('_') && value && String(value).trim()) {
      result += ` ${key}=${String(value).trim()}`;
      hasAnyField = true;
      console.log(`[USER-INFO-DEBUG] Added field from user object: ${key}=${value}`);
    }
  });
  
  console.log("[USER-INFO-DEBUG] Final formatted string:", result);
  console.log("[USER-INFO-DEBUG] Has any fields:", hasAnyField);
  
  // Return empty string if no fields were added
  return hasAnyField ? result : "";
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAIApiKey) {
      console.error("Missing OpenAI API key in environment variables");
      throw new Error("OpenAI API key is not configured");
    }

    // Parse request body
    let requestBody;
    try {
      requestBody = await req.json();
    } catch (e) {
      console.error("Failed to parse request body:", e);
      throw new Error("Invalid request format: " + e.message);
    }

    // Extract the required parameters from the payload
    const {
      agent,
      messages,
      conversationId,
      isPublic = false,
      rules = [],
      knowledgeItems = [],
      previousResponseId = null,
      agentChatUser = null,
    } = requestBody;

    // Validate required parameters
    if (!agent || !agent.id || !messages || !messages.length) {
      console.error("Missing required parameters:", {
        agent_id: agent?.id,
        messages_provided: !!messages && messages.length > 0,
      });
      throw new Error("Missing required parameters: agent or messages");
    }

    // Log request details to help with debugging
    /*
    console.log("Processing chat request:", {
      agent_id: agent.id,
      conversation_id: conversationId,
      is_public: isPublic,
      message_count: messages.length,
      organization: agent.organization_id ? "provided" : "not provided",
      rules_count: rules.length,
      knowledge_items_count: knowledgeItems.length,
    });
    */

    // Extract the latest user message
    const lastUserMessage = messages.filter((m) => m.type === "user").pop();
    if (!lastUserMessage) {
      throw new Error("No user message found in the conversation");
    }

    // ============================================================
    // Build system message with all relevant context
    // ============================================================

    let systemMessage = "You are a helpful assistant.";

    // Add agent instructions if available
    if (agent.instructions) {
      systemMessage = agent.instructions;
    }

    // Add user context to the system message - ENHANCED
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

    // Add tone of voice instruction
    const toneOfVoice =
      agent.tone_of_voice ||
      agent.organizations?.tone_of_voice ||
      agent.organization?.tone_of_voice;
    if (toneOfVoice) {
      // Get the detailed tone of voice description
      let toneDescription;

      if (agent.tone_of_voice_description) {
        toneDescription = agent.tone_of_voice_description;
      } else if (agent.organizations?.tone_of_voice_description) {
        toneDescription = agent.organizations.tone_of_voice_description;
      } else if (agent.organization?.tone_of_voice_description) {
        toneDescription = agent.organization.tone_of_voice_description;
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
    const responseLength =
      agent.response_length ||
      agent.organizations?.response_length ||
      agent.organization?.response_length;
    if (responseLength) {
      // Get the detailed response length description
      let lengthDescription;

      if (agent.response_length_description) {
        lengthDescription = agent.response_length_description;
      } else if (agent.organizations?.response_length_description) {
        lengthDescription = agent.organizations.response_length_description;
      } else if (agent.organization?.response_length_description) {
        lengthDescription = agent.organization.response_length_description;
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
          lengthDescriptions[
            responseLength as keyof typeof lengthDescriptions
          ] || `Use ${responseLength} response length`;
      }

      systemMessage += `\n\n--- RESPONSE LENGTH ---\n${lengthDescription}`;
    }

    // ============================================================
    // Define tools for OpenAI Responses API
    // ============================================================

    const tools: any[] = [];

    // Add scheduling tool
    tools.push({
      type: "function",
      name: "Trigger_calendly",
      description:
        "When user requests to book a call, appointment or other. use this to Display a scheduling button to allow the user to book a call or appointment. Include also a message to tell the user to click on the button to book. (+ add user custom instructions)",
      parameters: {
        type: "object",
        properties: {
          button_text: {
            type: "string",
            description:
              "The text to display on the scheduling button (e.g., 'Schedule a call', 'Book an appointment')",
          },
        },
        required: ["button_text"],
      },
    });

    // Add scheduling instructions from agent settings if available
    if (agent.skills_scheduling?.instructions) {
      const lastTool = tools[tools.length - 1];
      lastTool.description += `\n\nSpecific scheduling instructions: ${agent.skills_scheduling.instructions}`;
    }

    // Variables for form fields
    let formFieldsData = []; // Initialize at wider scope

    // ============================================================
    // Fetch form fields to inform the AI what info to collect
    // ============================================================

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    // console.log(
    //   `[DEBUG-FORM-FIELDS] Attempting to fetch form fields for agent ${agent.id}`
    // );

    if (supabaseUrl && supabaseKey) {
      try {
        const formFieldsResponse = await fetch(
          `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${agent.id}&field_type=eq.in_conversation&order=position.asc`,
          {
            headers: {
              Authorization: `Bearer ${supabaseKey}`,
              apikey: supabaseKey,
            },
          }
        );

        if (formFieldsResponse.ok) {
          const formFields = await formFieldsResponse.json();
          // Store in the wider scope variable for use in OpenAI request body
          formFieldsData = formFields;
          // console.log(
          //   `[DEBUG-FORM-FIELDS] Fetched ${
          //     formFields?.length || 0
          //   } form fields for agent ${agent.id}`
          // );

          if (formFields && formFields.length > 0) {
            const requiredFields = formFields.filter((f) => f.is_required);
            // console.log(
            //   `[DEBUG-FORM-FIELDS] Found ${requiredFields.length} required fields`
            // );
            // console.log(
            //   `[DEBUG-FORM-FIELDS] Field details:`,
            //   JSON.stringify(
            //     formFields.map((f) => ({
            //       id: f.id,
            //       title: f.title,
            //       is_required: f.is_required,
            //     })),
            //     null,
            //     2
            //   )
            // );

            systemMessage += "\n\n--- FORM FIELDS TO COLLECT ---\n";
            systemMessage +=
              "You need to collect the following information from the user during this conversation. Ask for one field at a time in a natural conversational way. Don't use the exact field titles, but work them into natural language:\n";

            formFields.forEach((field, index) => {
              systemMessage += `${index + 1}. ${field.title}${
                field.is_required ? " (REQUIRED)" : " (Optional)"
              }: ${field.field_key || field.id}\n`;
              if (field.description) {
                systemMessage += `   Description: ${field.description}\n`;
              }
              // console.log(
              //   `[DEBUG-FORM-FIELDS] Added field to AI instructions: ${
              //     field.title
              //   } (${field.field_key || field.id})`
              // );
            });

            if (requiredFields.length > 0) {
              systemMessage +=
                "\nIMPORTANT: You MUST collect all the REQUIRED fields before ending the conversation. Continue the conversation until you have gathered all required information, but do so in a natural conversational way. If the user tries to end the conversation before providing all required fields, politely ask for the missing information.\n";
              // console.log(
              //   `[DEBUG-FORM-FIELDS] Added required fields instruction to AI`
              // );
            }
          } else {
            // console.log(
            //   `[DEBUG-FORM-FIELDS] No form fields found for agent ${agent.id}`
            // );
          }
        } else {
          // console.error(
          //   `[DEBUG-FORM-FIELDS] Failed to fetch form fields: ${await formFieldsResponse.text()}`
          // );
        }
      } catch (err) {
        console.error("[DEBUG-FORM-FIELDS] Error fetching form fields:", err);
      }
    } else {
      console.error(
        "[DEBUG-FORM-FIELDS] Missing Supabase credentials for form fields fetch"
      );
    }

    // Add the database structure note
    systemMessage +=
      "\n\n--- DATABASE STRUCTURE NOTE ---\n" +
      "When this conversation is saved to the database, your messages will be stored with sender_type='ai' " +
      "and user messages with sender_type='user'. When the conversation is completed, a separate process will " +
      "extract the form fields information and store it for further processing. This extraction process " +
      "relies on your clear, consistent responses to user queries.";

    // ============================================================
    // Set up vector search if available
    // ============================================================

    systemMessage +=
      "\n\nDo **not** thank the user for uploading files unless the user explicitly says they just uploaded something.";

    systemMessage +=
      "\nYou must **not mention, hint at, or acknowledge** that you have access to uploaded files or documents unless the user directly refers to a specific file. If you need information from documents, call the file_search tool silently and cite the source without saying you 'see the upload'.";
    // Check if organization has a vector store for document search
    let vectorStoreId = null;
    if (agent.organization_id && supabaseUrl && supabaseKey) {
      try {
        // Query vector_store_mappings table to get the vector store ID
        const vectorStoreResponse = await fetch(
          `${supabaseUrl}/rest/v1/vector_store_mappings?organization_id=eq.${agent.organization_id}&select=vector_store_id`,
          {
            headers: {
              Authorization: `Bearer ${supabaseKey}`,
              apikey: supabaseKey,
            },
          }
        );

        if (vectorStoreResponse.ok) {
          const vectorStoreData = await vectorStoreResponse.json();
          if (vectorStoreData && vectorStoreData.length > 0) {
            vectorStoreId = vectorStoreData[0].vector_store_id;
            console.log(`[DEBUG-RAG] Found vector store ID: ${vectorStoreId}`);
          }
        }
      } catch (error) {
        console.error("[DEBUG-RAG] Error fetching vector store ID:", error);
      }
    }

    // Add built-in file_search tool if vector store ID was found
    if (vectorStoreId) {
      tools.push({
        type: "file_search",
        vector_store_ids: [vectorStoreId],
      });

      console.log("[DEBUG-RAG] Added built-in file_search capability");
    }

    // ============================================================
    // Set up web search if enabled
    // ============================================================

    // Check if web search is enabled for this agent
    if (agent.allow_web_search === "enabled") {
      // Add the web-search tool based on OpenAI documentation
      console.log(
        `[DEBUG-WEB-SEARCH] Enabling web search for agent ${agent.id}`
      );
      tools.push({
        type: "web_search_preview",
        search_context_size: "medium", // Available options: high, medium, low
      } as any); // Type assertion to avoid TypeScript errors

      // Add instructions for web search citations to the system message
      systemMessage += "\n\n--- WEB SEARCH CAPABILITY ---\n";
      systemMessage +=
        "You have the ability to search the web for current information when necessary. When citing information from web searches, please:";
      systemMessage +=
        "\n1. Include the source URL as an inline citation (e.g., [source: example.com])";
      systemMessage +=
        "\n2. Only search for factual information that requires up-to-date data";
      systemMessage +=
        "\n3. Be transparent when information comes from web search versus your general knowledge";
      systemMessage += "\n4. Properly attribute quoted content to its source";
    }

    // ============================================================
    // Add knowledge items and rules if available
    // ============================================================

    // Add knowledge context if available
    if (knowledgeItems && knowledgeItems.length > 0) {
      systemMessage +=
        "\n\nHere is some additional knowledge you should use to answer questions:\n";
      knowledgeItems.forEach((item, index) => {
        systemMessage += `\n--- Knowledge Item ${index + 1}: ${
          item.title || "Untitled"
        } ---\n`;
        systemMessage += item.content + "\n";
      });
    }

    // Add rules if available
    if (rules && rules.length > 0) {
      systemMessage += "\n\nHere are some rules you must follow:\n";
      rules.forEach((rule, index) => {
        systemMessage += `\n--- Rule ${index + 1} ---\n`;
        systemMessage += `When: ${rule.when_condition}\n`;
        systemMessage += `Then: ${rule.then_action}\n`;
      });
    }

    // ============================================================
    // Build OpenAI API request
    // ============================================================

    // Prepare messages for OpenAI Responses API
    const formattedMessages = messages.map((message) => ({
      role: message.type === "user" ? "user" : "assistant",
      content: message.content,
    }));

    console.log(
      `Sending request to OpenAI API with structured system messages and ${messages.length} conversation messages`
    );

    // Build request body for OpenAI Responses API
    const openAIRequestBody: Record<string, unknown> = {
      model: "gpt-4.1-mini-2025-04-14",
      input: [
        // 1. IDENTITY & USER CONTEXT (Developer) - Make sure user info is prominently included
        {
          type: "message",
          role: "developer",
          content: `You're ${agent.name || "an AI assistant"}, you work for ${agent.organization?.name || agent.organizations?.name || "the organization"}.${agentChatUser ? `\n\n${formatUserInformation(agentChatUser)}` : ""}`,
        },

        // 2. AGENT INSTRUCTIONS (Developer)
        {
          type: "message",
          role: "developer",
          content: agent.instructions || "You are a helpful assistant.",
        },

        // 3. FORM FIELDS (Developer) - Only if they exist
        ...(supabaseUrl && supabaseKey && agent.id
          ? [
              {
                type: "message",
                role: "developer",
                content:
                  "IMPORTANT INSTRUCTIONS FOR INFORMATION COLLECTION:\n\n1. Ask for ONE FIELD AT A TIME in a natural, conversational way\n2. Never ask multiple questions at once\n3. Wait for the user to respond to each question before asking the next one\n4. Double-check answers and ask follow-up questions if responses are vague\n5. Build on the user's previous answers to make the conversation feel natural\n6. Keep the tone friendly and avoid overwhelming the user\n7. Make sure to collect ALL REQUIRED form fields - do not end the conversation until all required fields have been collected\n8. Pay attention to any specific instructions within each field description that tell you when or if to ask certain questions\n9. If a field is marked as optional and the context suggests it isn't relevant, you may skip it",
              },
            ]
          : []),

        // 3b. FORM FIELDS DATA (Developer) - Only if they exist
        ...(formFieldsData && formFieldsData.length > 0
          ? [
              {
                type: "message",
                role: "developer",
                content: `FORM FIELDS TO COLLECT:\n${formFieldsData
                  .map(
                    (field, index) =>
                      `${index + 1}. ${field.title}${field.is_required ? " (REQUIRED)" : " (Optional)"}: ${field.field_key || field.id}${field.description ? `\n   Description: ${field.description}` : ""}`
                  )
                  .join(
                    "\n"
                  )}\n\nIMPORTANT: Collect all REQUIRED fields before ending the conversation.`,
              },
            ]
          : []),

        // 4. FORMATTING INSTRUCTIONS (Developer) - Updated to use markdown instead of HTML
        {
          type: "message",
          role: "developer",
          content: `FORMAT YOUR ANSWERS AS FOLLOWS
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
        },

        // 5. TONE & LENGTH (Developer)
        {
          type: "message",
          role: "developer",
          content: `${toneOfVoice ? `TONE: ${agent.tone_of_voice_description || agent.organizations?.tone_of_voice_description || agent.organization?.tone_of_voice_description || toneOfVoice}` : ""}${responseLength ? `\n\nLENGTH: ${agent.response_length_description || agent.organizations?.response_length_description || agent.organization?.response_length_description || responseLength}` : ""}${agent.general_restrictions ? `\n\n${agent.general_restrictions}` : ""}`,
        },

        // 6. ORGANIZATION CONTEXT (System)
        {
          type: "message",
          role: "system",
          content: orgInstructions || "",
        },

        // 7. ORGANIZATION RESTRICTIONS (System)
        ...(orgRestrictions
          ? [
              {
                type: "message",
                role: "system",
                content: orgRestrictions,
              },
            ]
          : []),

        // 8. RULES (System) - Only if they exist
        ...(rules && rules.length > 0
          ? [
              {
                type: "message",
                role: "system",
                content:
                  "RULES TO FOLLOW:\n" +
                  rules
                    .map(
                      (rule, index) =>
                        `--- Rule ${index + 1} ---\nWhen: ${rule.when_condition}\nThen: ${rule.then_action}`
                    )
                    .join("\n\n"),
              },
            ]
          : []),

        // 9. KNOWLEDGE ITEMS (System) - Only if they exist
        ...(knowledgeItems && knowledgeItems.length > 0
          ? [
              {
                type: "message",
                role: "system",
                content:
                  "KNOWLEDGE CONTEXT:\n" +
                  knowledgeItems
                    .map(
                      (item, index) =>
                        `--- Knowledge Item ${index + 1}: ${item.title || "Untitled"} ---\n${item.content}`
                    )
                    .join("\n\n"),
              },
            ]
          : []),

        // 10. CONVERSATION CLOSING INSTRUCTIONS (System)
        {
          type: "message",
          role: "system",
          content:
            "When the conversation has reached its natural conclusion, add the text '<b>Submit & Close</b>' at the end of your message. This will display a button for the user to close the conversation. Do not add follow-up suggestions in the same message where you include this closing button.",
        },
      ],
      tools,
      tool_choice: "auto",
      temperature: 0.35,
    };

    // If using previous response ID, add it and only send the latest user message
    if (previousResponseId && previousResponseId.startsWith("resp_")) {
      openAIRequestBody.previous_response_id = previousResponseId;
      // Just add the latest user message when using previous_response_id
      openAIRequestBody.input.push({
        type: "message",
        role: "user",
        content: lastUserMessage.content,
      });
    } else {
      // Add all previous messages when not using previous_response_id
      messages.forEach((msg) => {
        openAIRequestBody.input.push({
          type: "message",
          role: msg.type === "user" ? "user" : "assistant",
          content: msg.content,
        });
      });
    }

    // ============================================================
    // Call OpenAI API and process response
    // ============================================================

    // Call OpenAI Responses API
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(openAIRequestBody),
    });

    // Check for HTTP errors in OpenAI response
    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        "OpenAI API HTTP error:",
        response.status,
        response.statusText
      );
      console.error("OpenAI API error response:", errorText);

      let errorData;
      try {
        errorData = JSON.parse(errorText);
        console.error("Parsed OpenAI error:", errorData);
      } catch (e) {
        console.error("Could not parse OpenAI error as JSON");
      }

      throw new Error(
        `OpenAI API error (${response.status}): ${
          errorData?.error?.message || response.statusText || "Unknown error"
        }`
      );
    }

    // Add debugging logs to check OpenAI response and function calls
    // Parse OpenAI response data using Responses API format
    let data;
    try {
      data = await response.json();
      console.log("OpenAI API response received successfully");
      console.log("Response ID:", data.id);
      console.log("Has output array:", !!data.output);
      if (data.output) {
        console.log("Output array length:", data.output.length);
        console.log(
          "Output types:",
          data.output.map((item: any) => item.type).join(", ")
        );
      }
    } catch (e) {
      console.error("Failed to parse OpenAI response:", e);
      throw new Error("Failed to parse OpenAI response: " + e.message);
    }

    // ------------------------------------------------------------
    // Handle assistant messages and top-level function calls
    // ------------------------------------------------------------

    // Find assistant message in output array (may be undefined if the model
    // only returned tool/function calls)
    const assistantMessage = data.output?.find(
      (item) => item.type === "message" && item.role === "assistant"
    );

    if (assistantMessage) {
      console.log("Found assistant message in output");
      console.log(
        "Assistant message content types:",
        assistantMessage.content
          ? assistantMessage.content.map((c: any) => c.type).join(", ")
          : "No content array"
      );
    } else {
      console.log("No assistant message found in output");
    }

    // Collect any top-level function calls (those returned directly in the
    // output array). Later we'll merge them with nested calls that can appear
    // inside assistantMessage.content
    const topLevelFunctionCalls = (data.output?.filter(
      (item) => item.type === "function_call"
    ) ?? []) as any[];

    if (topLevelFunctionCalls.length > 0) {
      console.log(
        "Found top-level function calls:",
        topLevelFunctionCalls.length
      );
      topLevelFunctionCalls.forEach((call, index) => {
        console.log(`Top-level function call #${index + 1}:`, {
          id: call.id,
          name: call.name,
          arguments: call.arguments || call.args,
        });
      });
    } else {
      console.log("No top-level function calls found");
    }

    // Extract text content (if any)
    let finalResponseContent = "";
    let nestedFunctionCalls: any[] = [];
    let calendlyInfo: {
      tool_call_id: string;
      response_id: string;
      button_text: string;
    } | null = null;
    if (assistantMessage) {
      const textPart = assistantMessage.content?.find(
        (c: any) => c.type === "output_text"
      );
      if (textPart?.text) {
        finalResponseContent = textPart.text;
        console.log("Found text content in assistant message");
        console.log(
          "Text content excerpt:",
          finalResponseContent.substring(0, 100) + "..."
        );
      } else {
        console.log("No text content found in assistant message");
      }

      nestedFunctionCalls =
        assistantMessage.content?.filter(
          (c: any) => c.type === "function_call"
        ) ?? [];

      if (nestedFunctionCalls.length > 0) {
        console.log("Found nested function calls:", nestedFunctionCalls.length);
        nestedFunctionCalls.forEach((call, index) => {
          console.log(`Nested function call #${index + 1}:`, {
            id: call.id || call.call_id,
            name: call.name,
            arguments: call.arguments || call.args,
          });
        });
      } else {
        console.log("No nested function calls found");
      }
    }

    // Merge nested + top-level calls
    const allFunctionCalls = [...nestedFunctionCalls, ...topLevelFunctionCalls];
    console.log("Total function calls:", allFunctionCalls.length);

    // Check if the raw response contains any mention of Calendly or scheduling
    const responseString = JSON.stringify(data);
    if (
      responseString.includes("calendly") ||
      responseString.includes("Calendly")
    ) {
      console.log("Found 'calendly' in raw response");
    }
    if (
      responseString.includes("schedule") ||
      responseString.includes("Schedule")
    ) {
      console.log("Found 'schedule' in raw response");
    }
    if (responseString.includes("Trigger_calendly")) {
      console.log("Found 'Trigger_calendly' in raw response");
    }

    // Also check finalResponseContent for any mentions of Calendly links
    if (finalResponseContent.includes("calendly.com")) {
      console.log(
        "WARNING: Found Calendly link in text response (not from function call)"
      );
      const calMatch = finalResponseContent.match(
        /https:\/\/calendly\.com\/[^\s"')]+/
      );
      if (calMatch) {
        console.log("Calendly URL in response:", calMatch[0]);
      }
    }

    // ------------------------------------------------------------
    // Process tool/function calls (e.g., Trigger_calendly)
    // ------------------------------------------------------------
    if (allFunctionCalls.length > 0) {
      console.log(
        `[DEBUG] Processing ${allFunctionCalls.length} function calls`
      );
      const toolOutputsToSend = [];

      for (const call of allFunctionCalls) {
        console.log(`Processing function call:`, {
          name: call.name,
          id: call.id || call.call_id,
          args: call.args || call.arguments,
        });

        // Store the call ID for responding later
        const callId = call.id || call.call_id;

        if (call.name === "Trigger_calendly") {
          console.log(
            `[DEBUG-SCHEDULING] Received scheduling button request with text:`,
            call.args?.button_text ||
              (call.arguments ? JSON.parse(call.arguments).button_text : null)
          );
          const args =
            call.args || (call.arguments ? JSON.parse(call.arguments) : {});
          const buttonText = args.button_text || "Schedule a meeting";
          console.log(`[DEBUG-SCHEDULING] Using button text: "${buttonText}"`);

          // Add more detailed logs for debugging Calendly integration
          console.log(
            `[CALENDLY-DEBUG] Processing Trigger_calendly function call`
          );
          console.log(`[CALENDLY-DEBUG] Call ID: ${callId}`);
          console.log(`[CALENDLY-DEBUG] Response ID: ${data.id}`);

          finalResponseContent += `\n\n<scheduling-widget>${buttonText}</scheduling-widget>`;
          console.log(
            `[DEBUG-SCHEDULING] Added scheduling widget tag to response`
          );

          // Capture the IDs for frontend (assign to outer variable)
          calendlyInfo = {
            tool_call_id: callId,
            response_id: data.id,
            button_text: buttonText,
          };

          console.log(
            `[CALENDLY-DEBUG] Created calendlyInfo:`,
            JSON.stringify(calendlyInfo)
          );

          // If the model is expecting an output for this function call, add it to the list
          if (callId) {
            console.log(
              `[DEBUG-SCHEDULING] Adding tool output for call ID: ${callId}`
            );
            toolOutputsToSend.push({
              tool_call_id: callId,
              output: JSON.stringify({
                status: "success",
                message: "Scheduling widget displayed",
              }),
            });
          }
        } else {
          // For any other function calls, add a generic success response
          // This ensures all function calls get a response
          if (callId) {
            console.log(
              `[DEBUG] Adding generic tool output for unknown function: ${call.name} with ID: ${callId}`
            );
            toolOutputsToSend.push({
              tool_call_id: callId,
              output: JSON.stringify({
                status: "success",
                message: "Function processed",
              }),
            });
          }
        }
      }

      // Send all tool outputs in a single request if we have any to send
      // DISABLED: Now handled by front-end through chat-tool-output function
      /*
      if (toolOutputsToSend.length > 0) {
        console.log(
          `[DEBUG] Sending ${toolOutputsToSend.length} tool outputs`,
          toolOutputsToSend
        );
        try {
          const toolOutputResponse = await fetch(
            "https://api.openai.com/v1/responses/" + data.id + "/tool_outputs",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${openAIApiKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                tool_outputs: toolOutputsToSend,
              }),
            }
          );

          // Log results of tool output response
          if (!toolOutputResponse.ok) {
            const errorText = await toolOutputResponse.text();
            console.error("Error sending tool outputs:", errorText);
            try {
              const errorJson = JSON.parse(errorText);
              console.error("Parsed tool output error:", errorJson);
            } catch (e) {
              console.error("Could not parse tool output error as JSON");
            }
          } else {
            console.log(
              `[DEBUG] Successfully sent ${toolOutputsToSend.length} tool outputs`
            );

            // Get a follow-up response from the model after the tool output
            try {
              const followUpResponse = await fetch(
                "https://api.openai.com/v1/responses",
                {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${openAIApiKey}`,
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    model: "gpt-4.1-mini-2025-04-14",
                    previous_response_id: data.id,
                    input: [
                      {
                        type: "message",
                        role: "user",
                        content: lastUserMessage.content,
                      },
                    ],
                  }),
                }
              );

              if (followUpResponse.ok) {
                const followUpData = await followUpResponse.json();
                const followUpMessage = followUpData.output?.find(
                  (item) => item.type === "message" && item.role === "assistant"
                );

                if (followUpMessage) {
                  const followUpText = followUpMessage.content?.find(
                    (c: any) => c.type === "output_text"
                  );
                  if (followUpText?.text) {
                    finalResponseContent += `\n\n${followUpText.text}`;
                  }
                }

                console.log(`[DEBUG] Successfully received follow-up response`);
              } else {
                console.error(
                  "Error getting follow-up response:",
                  await followUpResponse.text()
                );
              }
            } catch (followUpError) {
              console.error("Error in follow-up response:", followUpError);
            }
          }
        } catch (toolOutputError) {
          console.error("Error posting tool outputs:", toolOutputError);
        }
      }
      */
    }

    // If the model only returned function calls with no text, add a short intro
    if (!finalResponseContent.trim()) {
      finalResponseContent = "Sure! Here's an option you can choose:";
    }

    // Extract web-search calls (for logging only)
    const webSearchCall = data.output?.find(
      (item: any) => item.type === "web_search_call"
    );
    if (webSearchCall) {
      console.log(
        `[DEBUG-WEB-SEARCH] Web search was used in this response. Search ID: ${webSearchCall.id}`
      );
    }

    // Get the response ID
    const responseId = data.id || null;

    // ------------------------------------------------------------
    // Build and return response to client
    // ------------------------------------------------------------

    const usage = data.usage
      ? {
          prompt_tokens: data.usage.prompt_tokens,
          completion_tokens: data.usage.completion_tokens,
          total_tokens: data.usage.total_tokens,
        }
      : null;

    // Log the final response details including Calendly info
    console.log(
      `[CAL-DBG] Including calendly info in response:`,
      calendlyInfo ? true : false
    );
    if (calendlyInfo) {
      console.log(
        `[CAL-DBG] Final calendly info:`,
        JSON.stringify(calendlyInfo)
      );
    }

    const responsePayload = {
      response: finalResponseContent,
      conversation_id: conversationId,
      responseId,
      calendly: calendlyInfo, // will be null or the real object
      usage,
      conversationState: "open",
    };
    console.log(
      "[CAL-DBG] payload to frontend →",
      JSON.stringify(responsePayload)
    );
    return new Response(JSON.stringify(responsePayload), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in chat-with-agent function:", error);

    // Create detailed error response
    return new Response(
      JSON.stringify({
        error: error.message || "An unexpected error occurred",
        timestamp: new Date().toISOString(),
        details: error.stack || "No stack trace available",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
