
// Define tools for the OpenAI API
export function buildTools() {
  const tools = [];
  
  // Add web search tool
  tools.push({
    type: "web_search_preview"
  });
  
  // Add close conversation tool - using correct structure for the Responses API
  tools.push({
    type: "function",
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
  });
  
  return tools;
}

// Check if conversation was closed via function call or farewell message
export function checkIfConversationClosed(data) {
  // Check for function calls in the response
  if (data.output) {
    // Look for function_call items with name 'close_conversation'
    const closeFunctionCalls = data.output.filter(item => 
      item.type === 'function_call' && item.name === 'close_conversation'
    );
    
    if (closeFunctionCalls && closeFunctionCalls.length > 0) {
      return true;
    }
  }
  
  // Check for farewell phrases in text content
  let textContent = '';
  
  // Extract text content from different possible formats
  if (data.output) {
    data.output.forEach(item => {
      if (item.type === 'message' && item.role === 'assistant') {
        if (typeof item.content === 'string') {
          textContent += item.content + ' ';
        } else if (Array.isArray(item.content)) {
          item.content.forEach(part => {
            if (part.type === 'text' || part.type === 'output_text') {
              textContent += (part.text || part.value || '') + ' ';
            }
          });
        }
      } else if (item.type === 'text') {
        textContent += (item.text || item.value || '') + ' ';
      }
    });
  }
  
  // Legacy format support
  if (typeof data.output?.content === 'string') {
    textContent += data.output.content;
  }
  
  // Check for farewell phrases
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
