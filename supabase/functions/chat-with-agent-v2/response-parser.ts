
// Parse OpenAI response from the Responses API
export function parseAssistantResponse(data) {
  // Extract text content from the response
  let assistantContent = data.output?.content || '';
  
  // Extract web search results if present
  if (data.output?.web_search_results && data.output.web_search_results.length > 0) {
    const searchResultsText = '\n\n**Web Search References:**\n' + 
      data.output.web_search_results.map((result, index) => 
        `${index + 1}. [${result.title}](${result.url}) - ${result.snippet.substring(0, 100)}...`
      ).join('\n');
    
    // Add search results at the end of assistant content
    assistantContent += searchResultsText;
  }
  
  // Check for function calls
  const conversationClosed = checkIfConversationClosed(data);
  
  return { assistantContent, conversationClosed };
}

// Helper function to check if conversation was closed
function checkIfConversationClosed(data) {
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
    assistantContent.toLowerCase().includes(phrase.toLowerCase())
  );
}
