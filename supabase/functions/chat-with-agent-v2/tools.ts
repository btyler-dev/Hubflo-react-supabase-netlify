
// Define tools for the OpenAI API
export function buildTools() {
  const tools = [];
  
  // Add web search tool (this is correctly formatted)
  tools.push({
    type: "web_search_preview"
  });
  
  // Add close conversation tool - fixing structure to match OpenAI's spec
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
  // Check for tool calls in the response
  if (data.output?.tool_calls) {
    const closeFunctionCalls = data.output.tool_calls.filter(call => 
      call.name === 'close_conversation'
    );
    
    if (closeFunctionCalls && closeFunctionCalls.length > 0) {
      return true;
    }
  }
  
  // Check for content in response
  const assistantContent = data.output?.content || '';
  
  // Then check for farewell phrases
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
    assistantContent.toLowerCase().includes(phrase.toLowerCase())
  );
}
