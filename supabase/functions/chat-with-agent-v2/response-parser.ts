
// Parse OpenAI response
export function parseAssistantResponse(data) {
  try {
    // Initialize default return values
    let assistantContent = "";
    let conversationClosed = false;
    
    // Find assistant message in the output array
    if (data.output && Array.isArray(data.output)) {
      const assistantMessage = data.output.find(item => 
        item.type === 'message' && item.role === 'assistant'
      );
      
      if (assistantMessage) {
        // Extract text content from the message's content array
        if (Array.isArray(assistantMessage.content)) {
          const textContent = assistantMessage.content.find(content => 
            content.type === 'output_text'
          );
          
          if (textContent && textContent.text) {
            assistantContent = textContent.text;
          } else {
            // Fallback: Try to extract text from all content parts
            assistantContent = assistantMessage.content
              .filter(item => item.type === 'output_text' || item.type === 'text')
              .map(item => item.text || '')
              .join('\n')
              .trim();
          }
          
          // Check for function calls to close the conversation
          const closeFunctionCalls = assistantMessage.content.filter(content => 
            content.type === 'function_call' && content.name === 'close_conversation'
          );
          
          if (closeFunctionCalls && closeFunctionCalls.length > 0) {
            console.log("Found close_conversation function call");
            conversationClosed = true;
          }
        } else if (typeof assistantMessage.content === 'string') {
          // Legacy format support
          assistantContent = assistantMessage.content;
        }
      }
    } else if (typeof data.output === 'string') {
      // Simplest case - direct string output
      assistantContent = data.output;
    }
    
    // If no content was found through specific paths, but we have data
    if (!assistantContent && data) {
      console.log("Using fallback content extraction method");
      
      // Try to extract from other possible paths
      if (data.choices && data.choices[0]?.message?.content) {
        assistantContent = data.choices[0].message.content;
      } else if (data.content) {
        assistantContent = data.content;
      } else if (data.text) {
        assistantContent = data.text;
      }
    }
    
    // Ensure assistantContent is a string
    if (typeof assistantContent !== 'string') {
      console.error("assistantContent is not a string:", typeof assistantContent);
      assistantContent = String(assistantContent || "");
    }
    
    // If no conversation close was detected via function, check for farewell phrases
    if (!conversationClosed && assistantContent.length > 0) {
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
        assistantContent.toLowerCase().includes(phrase.toLowerCase())
      );
      
      if (conversationClosed) {
        console.log("Found farewell phrase in text content");
      }
    }
    
    return { assistantContent, conversationClosed };
  } catch (error) {
    console.error("Error parsing assistant response:", error);
    // Return empty but valid response on error
    return { 
      assistantContent: "Sorry, there was an error processing the response.", 
      conversationClosed: false 
    };
  }
}
