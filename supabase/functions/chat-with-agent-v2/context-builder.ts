import { fetchFormFields } from "./database.ts";

/**
 * @deprecated This module is part of the deprecated chat-with-agent-v2 function.
 * Please use chat-with-agent instead.
 */

// Builds complete system message from all agent context
export async function buildSystemMessage(agent, rules, knowledgeItems) {
  // Start with the base agent instructions
  let systemMessage = agent.instructions || "You are a helpful assistant.";
  
  // 1. Add agent-specific context first
  systemMessage = addAgentContext(systemMessage, agent);
  
  // 2. Add knowledge items (keeping with agent context as they're related)
  systemMessage = addKnowledgeItems(systemMessage, knowledgeItems);
  
  // 3. Add form fields (fetched from database)
  const formFieldsInstructions = await getFormFieldsInstructions(agent.id);
  systemMessage += formFieldsInstructions;
  
  // 4. Add UI-specific instructions (including follow-up suggestions)
  systemMessage = addUIInstructions(systemMessage);
  
  // 5. Add organization context
  systemMessage = addOrganizationContext(systemMessage, agent);
  
  // 6. Add web search instructions if enabled
  systemMessage = addWebSearchInstructions(systemMessage, agent);
  
  // 7. Add conversation management instructions
  systemMessage = addConversationManagementInstructions(systemMessage);
  
  // 8. Add rules last
  systemMessage = addRules(systemMessage, rules);
  
  return systemMessage;
}

// Add web search instructions based on the settings
function addWebSearchInstructions(systemMessage, agent) {
  // Check if web search is enabled (handling both legacy string and new JSONB format)
  if (!agent.allow_web_search) {
    return systemMessage;
  }

  // Get the organization website from agent data
  const organizationWebsite = agent.organization?.website || agent.organizations?.website || null;
  
  let webSearchSettings;
  
  // Handle legacy string format ('enabled' or 'disabled')
  if (typeof agent.allow_web_search === 'string') {
    webSearchSettings = {
      google_search: agent.allow_web_search === 'enabled',
      company_website: false,
      selected_links: []
    };
  } else {
    // Handle new JSONB format
    try {
      // If it's already parsed as an object
      if (typeof agent.allow_web_search === 'object') {
        webSearchSettings = agent.allow_web_search;
      } else {
        // If it's a JSON string, parse it
        webSearchSettings = JSON.parse(agent.allow_web_search);
      }
    } catch (e) {
      // Fallback to disabled if parsing fails
      webSearchSettings = {
        google_search: false,
        company_website: false,
        selected_links: []
      };
    }
  }

  // Only proceed if any web search feature is enabled
  if (!webSearchSettings.google_search && 
      !webSearchSettings.company_website && 
      (!webSearchSettings.selected_links || webSearchSettings.selected_links.length === 0)) {
    return systemMessage;
  }

  // Add web search instructions
  systemMessage += "\n\n--- WEB SEARCH CAPABILITY ---\n";
  
  if (webSearchSettings.google_search) {
    systemMessage += "You have the ability to search the web for current information when necessary.";
  } else {
    systemMessage += "You have the ability to search specific websites for information when necessary.";
  }
  
  // Add company website instruction if enabled
  if (webSearchSettings.company_website && organizationWebsite) {
    systemMessage += `\n\nYou can search the company website: ${organizationWebsite}`;
  }
  
  // Add selected links instructions
  if (webSearchSettings.selected_links && webSearchSettings.selected_links.length > 0) {
    systemMessage += "\n\nYou can search the following websites:";
    webSearchSettings.selected_links.forEach(link => {
      systemMessage += `\n- ${link}`;
    });
  }
  
  // Add citation instructions
  systemMessage += "\n\nWhen citing information from web searches, please:";
  systemMessage += "\n1. Include the source URL as an inline citation (e.g., [source: example.com])";
  systemMessage += "\n2. Only search for factual information that requires up-to-date data";
  systemMessage += "\n3. Be transparent when information comes from web search versus your general knowledge";
  systemMessage += "\n4. Properly attribute quoted content to its source";

  return systemMessage;
}

function addOrganizationContext(systemMessage, agent) {
  // Add org instructions
  const orgInstructions = agent.organizations?.general_instructions || agent.organization?.general_instructions;
  if (orgInstructions) {
    systemMessage += "\n\n" + orgInstructions;
  }
  // Add org restrictions
  const orgRestrictions = agent.organizations?.general_restrictions || agent.organization?.general_restrictions;
  if (orgRestrictions) {
    systemMessage += "\n\n" + orgRestrictions;
  }
  return systemMessage;
}
function addAgentContext(systemMessage, agent) {
  // Add agent-specific instructions
  if (agent.general_instructions) {
    systemMessage += "\n\n" + agent.general_instructions;
  }
  // Add agent-specific restrictions
  if (agent.general_restrictions) {
    systemMessage += "\n\n" + agent.general_restrictions;
  }
  // Add tone of voice
  const toneOfVoice = agent.tone_of_voice || agent.organizations?.tone_of_voice || agent.organization?.tone_of_voice;
  if (toneOfVoice) {
    const toneDescription = getToneDescription(agent, toneOfVoice);
    systemMessage += `\n\n--- TONE OF VOICE ---\n${toneDescription}`;
  }
  // Add response length
  const responseLength = agent.response_length || agent.organizations?.response_length || agent.organization?.response_length;
  if (responseLength) {
    const lengthDescription = getLengthDescription(agent, responseLength);
    systemMessage += `\n\n--- RESPONSE LENGTH ---\n${lengthDescription}`;
  }
  return systemMessage;
}
function addKnowledgeItems(systemMessage, knowledgeItems) {
  if (knowledgeItems && knowledgeItems.length > 0) {
    systemMessage += "\n\nHere is some additional knowledge you should use to answer questions:\n";
    knowledgeItems.forEach((item, index)=>{
      systemMessage += `\n--- Knowledge Item ${index + 1}: ${item.title || 'Untitled'} ---\n${item.content}\n`;
    });
  }
  return systemMessage;
}
function addRules(systemMessage, rules) {
  if (rules && rules.length > 0) {
    systemMessage += "\n\nHere are some rules you must follow:\n";
    rules.forEach((rule, index)=>{
      systemMessage += `\n--- Rule ${index + 1} ---\nWhen: ${rule.when_condition}\nThen: ${rule.then_action}\n`;
    });
  }
  return systemMessage;
}
function addUIInstructions(systemMessage) {
  // Add mandatory formatting section at the beginning
  systemMessage += `\n\n### MANDATORY RESPONSE FORMAT
EVERY response must end with exactly 2-3 follow-up suggestions in <f> tags, unless you are closing the conversation.

Your responses must follow this exact pattern:
1. Your helpful answer to the user's question
2. 2-3 follow-up suggestions in <f> tags on separate lines

Example format:
[Your helpful answer]

<f>First follow-up suggestion</f>
<f>Second follow-up suggestion</f>

The follow-up suggestions must:
• Be directly relevant to the user's last message
• Be phrased as things the user might type next
• Contain NO explanatory text around them
• Be short (1-5 words each)

### CLOSE THE CONVERSATION
When the chat has reached its natural conclusion *or* you have collected all REQUIRED information, add the exact text <b>Submit & Close</b> as the **final token** of your message. Do not explain the button. Do not add follow-up suggestions in the same message.`;

  return systemMessage;
}
function addConversationManagementInstructions(systemMessage) {
  systemMessage += "\n\n--- CONVERSATION MANAGEMENT ---\n";
  systemMessage += "You have the ability and responsibility to close conversations when they've reached a natural conclusion. To close a conversation, use the close_conversation function with an appropriate farewell message. Close the conversation when:";
  systemMessage += "\n1. The user's inquiry has been fully addressed";
  systemMessage += "\n2. The conversation has reached a natural conclusion";
  systemMessage += "\n3. The user has indicated they have no further questions";
  systemMessage += "\n4. You've provided a final response with a clear conclusion";
  systemMessage += "\n5. You have collected ALL required form fields (if any)";
  systemMessage += "\nAfter providing a farewell message that indicates the conversation is ending, ALWAYS use the close_conversation function.";
  return systemMessage;
}
async function getFormFieldsInstructions(agentId) {
  // Fetch form fields from database
  const formFields = await fetchFormFields(agentId);
  if (!formFields || formFields.length === 0) {
    return "";
  }
  const requiredFields = formFields.filter((f)=>f.is_required);
  let instructions = "\n\n--- FORM FIELDS TO COLLECT ---\n";
  instructions += "You need to collect the following information from the user during this conversation. Ask for one field at a time in a natural conversational way. Don't use the exact field titles, but work them into natural language:\n";
  formFields.forEach((field, index)=>{
    instructions += `${index + 1}. ${field.title}${field.is_required ? ' (REQUIRED)' : ' (Optional)'}: ${field.field_key}\n`;
    if (field.description) {
      instructions += `   Description: ${field.description}\n`;
    }
  });
  if (requiredFields.length > 0) {
    instructions += "\nIMPORTANT: You MUST collect all the REQUIRED fields before ending the conversation. Continue the conversation until you have gathered all required information, but do so in a natural conversational way. If the user tries to end the conversation before providing all required fields, politely ask for the missing information.\n";
  }
  return instructions;
}
// Helper functions for tone and length descriptions
function getToneDescription(agent, toneOfVoice) {
  // Get tone description from agent or use default
  let toneDescription;
  if (agent.tone_of_voice_description) {
    toneDescription = agent.tone_of_voice_description;
  } else if (agent.organizations?.tone_of_voice_description) {
    toneDescription = agent.organizations.tone_of_voice_description;
  } else if (agent.organization?.tone_of_voice_description) {
    toneDescription = agent.organization.tone_of_voice_description;
  } else {
    // Fallback descriptions
    const toneDescriptions = {
      "Professional": "Use formal language, avoid casual expressions, maintain a business-appropriate tone at all times. Be respectful, precise, and thorough while avoiding humor or personal anecdotes.",
      "Friendly": "Adopt a warm, approachable tone that balances professionalism with conversational friendliness. Use occasional light humor where appropriate and show empathy in responses. Aim to sound like a helpful colleague.",
      "Casual": "Use relaxed, everyday language that feels conversational and informal. Feel free to use common expressions, contractions, and a more personal tone. Be friendly and relatable while remaining respectful.",
      "Technical": "Employ precise terminology and detailed explanations. Prioritize accuracy and thoroughness over simplicity. Use industry-standard terms and concepts, and provide context for technical information.",
      "Empathetic": "Focus on understanding and acknowledging user feelings. Use supportive language, validate concerns, and demonstrate active listening. Show compassion and patience in all interactions."
    };
    toneDescription = toneDescriptions[toneOfVoice] || `Use a ${toneOfVoice} tone of voice`;
  }
  return toneDescription;
}
function getLengthDescription(agent, responseLength) {
  // Get length description from agent or use default
  let lengthDescription;
  if (agent.response_length_description) {
    lengthDescription = agent.response_length_description;
  } else if (agent.organizations?.response_length_description) {
    lengthDescription = agent.organizations.response_length_description;
  } else if (agent.organization?.response_length_description) {
    lengthDescription = agent.organization.response_length_description;
  } else {
    // Fallback descriptions
    const lengthDescriptions = {
      "Balanced": "Provide comprehensive answers that cover all necessary details while remaining concise. Aim for 2-3 paragraphs for complex questions, with bulleted lists where appropriate. Strike a balance between thoroughness and brevity.",
      "Concise": "Keep responses brief and to the point. Use short paragraphs, focus only on the most essential information, and minimize examples unless specifically requested. Ideal for busy users who need quick answers.",
      "Detailed": "Provide thorough, comprehensive responses that explore all aspects of a question. Include examples, context, and additional relevant information. Use multiple paragraphs, lists, and structured information where helpful.",
      "Minimal": "Provide the shortest possible answers that still address the question. Use single sentences or very short paragraphs. Focus exclusively on answering exactly what was asked with no additional information.",
      "Comprehensive": "Deliver exhaustive responses that cover every angle of a topic. Include detailed explanations, multiple examples, potential alternatives, and related considerations. Prioritize completeness over brevity."
    };
    lengthDescription = lengthDescriptions[responseLength] || `Use ${responseLength} response length`;
  }
  return lengthDescription;
}
