
// Parse OpenAI response from the Responses API
export function parseAssistantResponse(data) {
  // Initialize the content variable
  let assistantContent = '';
  
  // Check if there's text content in the response
  if (data.output) {
    // For text/message type responses
    const textItem = data.output.find(item => 
      item.type === 'message' && item.role === 'assistant'
    );
    
    if (textItem && textItem.content) {
      // If it's a structured content array with text entries
      if (Array.isArray(textItem.content)) {
        assistantContent = textItem.content
          .filter(part => part.type === 'text')
          .map(part => part.text)
          .join('');
      } else {
        // Direct text content
        assistantContent = textItem.content;
      }
    }
    
    // For simpler string content (backward compatibility)
    if (typeof data.output.content === 'string') {
      assistantContent = data.output.content;
    }
  }
  
  // Handle empty content case
  if (!assistantContent && data.text && typeof data.text === 'object') {
    assistantContent = data.text.value || '';
  }
  
  // Extract web search results if present
  if (data.output) {
    const webSearchItems = data.output.filter(item => item.type === 'web_search_call');
    if (webSearchItems && webSearchItems.length > 0) {
      // Process all web search calls and their results
      webSearchItems.forEach(searchItem => {
        if (searchItem.results && searchItem.results.length > 0) {
          const searchResultsText = '\n\n**Web Search References:**\n' + 
            searchItem.results.map((result, index) => 
              `${index + 1}. [${result.title}](${result.url}) - ${result.snippet?.substring(0, 100) || ''}...`
            ).join('\n');
          
          // Add search results at the end of assistant content
          assistantContent += searchResultsText;
        }
      });
    }
  }
  
  // Check for function calls (tool calls in the new API)
  const conversationClosed = checkIfConversationClosed(data);
  
  return { assistantContent, conversationClosed };
}

// Helper function to check if conversation was closed
function checkIfConversationClosed(data) {
  // Check for tool calls (function calls) in the response
  if (data.output) {
    // Find function calls of type "function_call" with name "close_conversation"
    const functionCalls = data.output.filter(item => 
      item.type === 'function_call' && item.name === 'close_conversation'
    );
    
    if (functionCalls && functionCalls.length > 0) {
      return true;
    }
  }
  
  // Check for content in response to look for farewell phrases
  let textToCheck = '';
  
  // Get content from any text output
  if (data.output) {
    // Check for message items with text content
    const textItems = data.output.filter(item => 
      (item.type === 'message' && item.role === 'assistant') || 
      (item.type === 'text')
    );
    
    if (textItems && textItems.length > 0) {
      textItems.forEach(item => {
        if (item.content) {
          if (typeof item.content === 'string') {
            textToCheck += item.content + ' ';
          } else if (Array.isArray(item.content)) {
            item.content.forEach(part => {
              if (part.type === 'text') {
                textToCheck += part.text + ' ';
              }
            });
          }
        }
      });
    }
    
    // Direct content check (backward compatibility)
    if (typeof data.output.content === 'string') {
      textToCheck += data.output.content;
    }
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
  
  return textToCheck && farewellPhrases.some(phrase => 
    textToCheck.toLowerCase().includes(phrase.toLowerCase())
  );
}
