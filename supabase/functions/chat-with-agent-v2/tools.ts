
// Define tools for the OpenAI API
export function buildTools() {
  const tools = [];
  
  // Add web search tool
  tools.push({
    type: "web_search"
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
      console.log("Found explicit close_conversation function call");
      return true;
    }
  }
  
  // Don't auto-close conversations based on text content alone
  // This prevents premature closing when the last form field is submitted
  // Only explicit function calls should close the conversation
  return false;
}

