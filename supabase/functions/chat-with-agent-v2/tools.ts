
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
  // Initialize as false
  let conversationClosed = false;
  
  try {
    // Check for function calls in the response
    if (data.output) {
      // Look for function_call items with name 'close_conversation'
      const assistantMessages = data.output.filter(item => 
        item.type === 'message' && item.role === 'assistant'
      );
      
      // Check each assistant message for function calls
      for (const message of assistantMessages) {
        if (Array.isArray(message.content)) {
          const closeFunctionCalls = message.content.filter(item => 
            item.type === 'function_call' && item.name === 'close_conversation'
          );
          
          if (closeFunctionCalls && closeFunctionCalls.length > 0) {
            console.log("Found close_conversation function call");
            conversationClosed = true;
            break;
          }
        }
      }
    }
    
    // If no function call found, check for farewell phrases in text content
    if (!conversationClosed) {
      // Extract text content
      let textContent = '';
      
      // Process different possible formats for the response
      if (Array.isArray(data.output)) {
        for (const item of data.output) {
          if (item.type === 'message' && item.role === 'assistant') {
            if (typeof item.content === 'string') {
              textContent += item.content + ' ';
            } else if (Array.isArray(item.content)) {
              for (const part of item.content) {
                if ((part.type === 'text' || part.type === 'output_text') && typeof part.text === 'string') {
                  textContent += part.text + ' ';
                }
              }
            }
          } else if (item.type === 'text' && typeof item.text === 'string') {
            textContent += item.text + ' ';
          }
        }
      }
      
      // Legacy format support
      if (data.output?.content && typeof data.output.content === 'string') {
        textContent += data.output.content;
      }
      
      // Ensure textContent is a string
      textContent = String(textContent);
      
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
      
      conversationClosed = farewellPhrases.some(phrase => 
        textContent.toLowerCase().includes(phrase.toLowerCase())
      );
      
      if (conversationClosed) {
        console.log("Found farewell phrase in text content");
      }
    }
    
    return conversationClosed;
  } catch (error) {
    console.error("Error checking if conversation closed:", error);
    // Default to not closing on error
    return false;
  }
}
