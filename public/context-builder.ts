import { fetchFormFields } from "./database.ts";

// Builds complete system message from all agent context
export async function buildSystemMessage(agent, rules, knowledgeItems) {
  let systemMessage = agent.instructions || "You are a helpful assistant.";
  
  // Add organization context
  systemMessage = addOrganizationContext(systemMessage, agent);
  
  // Add agent-specific context
  systemMessage = addAgentContext(systemMessage, agent);
  
  // Add knowledge items
  systemMessage = addKnowledgeItems(systemMessage, knowledgeItems);
  
  // Add rules
  systemMessage = addRules(systemMessage, rules);
  
  // Add form fields (fetched from database)
  const formFieldsInstructions = await getFormFieldsInstructions(agent.id);
  systemMessage += formFieldsInstructions;
  
  // Add UI-specific instructions
  systemMessage = addUIInstructions(systemMessage);
  
  // Add conversation management instructions
  systemMessage = addConversationManagementInstructions(systemMessage);
  
  return systemMessage;
}

function addOrganizationContext(systemMessage, agent) {
  // Add org instructions
  const orgInstructions = agent.organizations?.general_instructions || 
                          agent.organization?.general_instructions;
  if (orgInstructions) {
    systemMessage += "\n\n" + orgInstructions;
  }
  
  // Add org restrictions
  const orgRestrictions = agent.organizations?.general_restrictions || 
                         agent.organization?.general_restrictions;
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
  const toneOfVoice = agent.tone_of_voice || 
                      agent.organizations?.tone_of_voice || 
                      agent.organization?.tone_of_voice;
  if (toneOfVoice) {
    const toneDescription = getToneDescription(agent, toneOfVoice);
    systemMessage += `\n\n--- TONE OF VOICE ---\n${toneDescription}`;
  }
  
  // Add response length
  const responseLength = agent.response_length || 
                        agent.organizations?.response_length || 
                        agent.organization?.response_length;
  if (responseLength) {
    const lengthDescription = getLengthDescription(agent, responseLength);
    systemMessage += `\n\n--- RESPONSE LENGTH ---\n${lengthDescription}`;
  }
  
  return systemMessage;
}

function addKnowledgeItems(systemMessage, knowledgeItems) {
  if (knowledgeItems && knowledgeItems.length > 0) {
    systemMessage += "\n\nHere is some additional knowledge you should use to answer questions:\n";
    knowledgeItems.forEach((item, index) => {
      systemMessage += `\n--- Knowledge Item ${index + 1}: ${item.title || 'Untitled'} ---\n${item.content}\n`;
    });
  }
  
  return systemMessage;
}

function addRules(systemMessage, rules) {
  if (rules && rules.length > 0) {
    systemMessage += "\n\nHere are some rules you must follow:\n";
    rules.forEach((rule, index) => {
      systemMessage += `\n--- Rule ${index + 1} ---\nWhen: ${rule.when_condition}\nThen: ${rule.then_action}\n`;
    });
  }
  
  return systemMessage;
}

function addUIInstructions(systemMessage) {
  systemMessage += "\n\nIf relevant, you'll end your answer by suggesting a few quick follow up inputs to the user and format it with <f> tags. For example if asking a question like \"Do you live in NYC\" you can suggest <f>Yes</f> <f>No</f>. Keep in mind that the suggest answers or follow up should be kept short and look like it's a message written by the user not you as an answer or follow up. And only use if it makes sense";
  
  systemMessage += "\n\nWhen you are ready to close the conversation in the next interaction or believe the conversation is nearing its conclusion, add the text '<b>Submit & Close</b>' at the end of your message. This will display a button for the user to close the conversation.";
  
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
  
  const requiredFields = formFields.filter(f => f.is_required);
  
  let instructions = "\n\n--- FORM FIELDS TO COLLECT ---\n";
  instructions += "You need to collect the following information from the user during this conversation. Ask for one field at a time in a natural conversational way. Don't use the exact field titles, but work them into natural language:\n";
  
  formFields.forEach((field, index) => {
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