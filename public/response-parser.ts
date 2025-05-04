// Parse OpenAI response
export function parseAssistantResponse(data) {
  // Find assistant message
  const assistantMessage = data.output.find(item => 
    item.type === 'message' && item.role === 'assistant'
  );
  
  if (!assistantMessage) {
    return { assistantContent: "", conversationClosed: false };
  }
  
  // Extract text content
  const textContent = assistantMessage.content.find(content => 
    content.type === 'output_text'
  );
  
  const assistantContent = textContent?.text || '';
  
  // Check if conversation was closed by function call
  const functionCalls = assistantMessage.content.filter(content => 
    content.type === 'function_call' && content.name === 'close_conversation'
  );
  
  // If we have a function call to close, it's definitely closed
  if (functionCalls && functionCalls.length > 0) {
    return { assistantContent, conversationClosed: true };
  }
  
  // Otherwise check for farewell phrases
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
  
  const conversationClosed = farewellPhrases.some(phrase => 
    assistantContent.toLowerCase().includes(phrase.toLowerCase())
  );
  
  return { assistantContent, conversationClosed };
} 