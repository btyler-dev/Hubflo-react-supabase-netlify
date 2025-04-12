
// Parse OpenAI response from the Responses API
export function parseAssistantResponse(data) {
  // Detailed logging to understand the response structure
  console.log("Parsing OpenAI Responses API data:", {
    id: data.id,
    model: data.model,
    has_output: !!data.output,
    output_type: data.output ? typeof data.output : 'undefined',
    output_length: data.output ? data.output.length : 0,
    is_output_array: data.output ? Array.isArray(data.output) : false
  });
  
  // Initialize content variable
  let assistantContent = '';
  let conversationClosed = false;
  
  try {
    if (!data || !data.output) {
      throw new Error("Missing output field in OpenAI response");
    }
    
    // Log the full response for detailed debugging
    console.log("Full response structure:", JSON.stringify(data));
    
    // Check if output is an array - this is the expected format for Responses API
    if (Array.isArray(data.output)) {
      // Find the assistant message in the output array
      const assistantMessage = data.output.find(item => 
        item.type === 'message' && item.role === 'assistant'
      );
      
      if (assistantMessage) {
        console.log("Found assistant message:", JSON.stringify(assistantMessage));
        
        if (Array.isArray(assistantMessage.content)) {
          // Extract text from all text/content parts
          for (const part of assistantMessage.content) {
            if (part.type === 'output_text' && part.text) {
              console.log("Found output_text part:", part.text.substring(0, 50) + "...");
              assistantContent += part.text;
            }
          }
        } else if (typeof assistantMessage.content === 'string') {
          // Direct string content
          console.log("Found direct string content");
          assistantContent = assistantMessage.content;
        }
        
        // Check for function calls in the message content
        const functionCalls = assistantMessage.content?.filter(part => 
          part.type === 'function_call' && part.name === 'close_conversation'
        );
        
        if (functionCalls && functionCalls.length > 0) {
          console.log("Found close_conversation function call");
          conversationClosed = true;
        }
      }
    } 
    // Check for non-array output format
    else if (typeof data.output === 'object') {
      console.log("Output is an object, checking for content field");
      
      // Try to extract content from different locations
      if (data.output.content) {
        assistantContent = data.output.content;
        console.log("Found content in output.content");
      } else if (data.output.text) {
        assistantContent = data.output.text;
        console.log("Found content in output.text");
      } else if (data.output.message && data.output.message.content) {
        assistantContent = data.output.message.content;
        console.log("Found content in output.message.content");
      }
    }
    
    // If we still don't have content, try alternate locations
    if (!assistantContent) {
      if (data.content) {
        assistantContent = data.content;
        console.log("Using top-level content field");
      } else if (data.text) {
        assistantContent = data.text;
        console.log("Using top-level text field");
      }
    }
    
    // Check if all content extraction methods failed
    if (!assistantContent) {
      throw new Error("Could not extract any content from the response");
    }
    
    // Check for farewell phrases to determine if conversation is closed
    if (!conversationClosed) {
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
        console.log("Found farewell phrase in text");
      }
    }
    
    return { assistantContent, conversationClosed };
    
  } catch (error) {
    console.error("Error parsing assistant response:", error);
    console.error("Full response data:", JSON.stringify(data));
    
    // Return fallback content
    return {
      assistantContent: "I'm sorry, I was unable to generate a proper response. Please try again.",
      conversationClosed: false
    };
  }
}
