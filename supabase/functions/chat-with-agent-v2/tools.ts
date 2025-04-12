// Define tools for the OpenAI API
export function buildTools() {
  const tools = [];
  
  // Add close conversation tool
  tools.push({
    type: "function",
    function: {
      name: "close_conversation",
      description: "Close the current conversation with a farewell message when the conversation has reached its natural conclusion",
      parameters: {
        type: "object",
        properties: {
          farewell_message: {
            type: "string",
            description: "A friendly farewell message to end the conversation"
          }
        },
        required: ["farewell_message"]
      }
    }
  });
  
  return tools;
}

// Check if conversation was closed via function call or farewell message
export function checkIfConversationClosed(data) {
  // Check for function calls in the response
  const assistantMessage = data.output.find(item => 
    item.type === 'message' && item.role === 'assistant'
  );
  
  if (!assistantMessage) {
    return false;
  }
  
  // Check for function calls first
  const functionCalls = assistantMessage.content.filter(content => 
    content.type === 'function_call' && content.name === 'close_conversation'
  );
  
  if (functionCalls && functionCalls.length > 0) {
    return true;
  }
  
  // Then check for farewell phrases
  const textContent = assistantMessage.content.find(content => 
    content.type === 'output_text'
  )?.text || '';
  
  const farewellPhrases = [
    "thank you for chatting",
    "have a great day",
    "have a nice day",
    "have a good day",
    "farewell",
    "goodbye",
    "best of luck",
    "all the best",
    "take care",
    "best wishes",
    "I'll now close our conversation"
  ];
  
  return farewellPhrases.some(phrase => 
    textContent.toLowerCase().includes(phrase.toLowerCase())
  );
} 