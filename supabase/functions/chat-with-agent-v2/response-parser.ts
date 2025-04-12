
// Parse the OpenAI response to extract content and check if conversation is closed
export function parseAssistantResponse(data) {
  console.log("Parsing assistant response, data type:", typeof data);
  
  // Check for empty or invalid response
  if (!data || typeof data !== 'object') {
    console.error("Invalid response data received:", data);
    throw new Error("Empty or invalid response received from OpenAI");
  }
  
  let assistantContent = '';
  let conversationClosed = false;
  
  try {
    // Extract content from the response data
    if (data.output && Array.isArray(data.output)) {
      console.log(`Processing ${data.output.length} output items`);
      
      // Process each output item
      data.output.forEach((item, index) => {
        console.log(`Item ${index} type: ${item.type}`);
        
        if (item.type === 'message' && item.role === 'assistant') {
          if (typeof item.content === 'string') {
            assistantContent += item.content;
          } else if (Array.isArray(item.content)) {
            item.content.forEach(part => {
              if (part.type === 'text') {
                assistantContent += part.text;
              }
            });
          }
        } else if (item.type === 'text') {
          assistantContent += item.text;
        } else if (item.type === 'function_call' && item.name === 'close_conversation') {
          conversationClosed = true;
          if (item.arguments && item.arguments.farewell_message) {
            assistantContent += item.arguments.farewell_message;
          }
        }
      });
      
    } else if (data.choices && data.choices.length > 0) {
      // Fallback for older API format
      console.log("Using legacy format (choices array)");
      
      if (data.choices[0].message && data.choices[0].message.content) {
        assistantContent = data.choices[0].message.content;
      }
    }
    
    console.log("Extracted content length:", assistantContent.length);
    
    // Check if conversation should be closed
    if (!conversationClosed) {
      conversationClosed = checkIfConversationClosed(data);
    }
    
    return { assistantContent, conversationClosed };
  } catch (error) {
    console.error("Error parsing assistant response:", error);
    throw new Error("Failed to parse assistant response: " + error.message);
  }
}

// Check if conversation should be closed based on content
function checkIfConversationClosed(data) {
  if (!data) return false;
  
  // Extract all text content for analysis
  let textContent = '';
  
  if (data.output && Array.isArray(data.output)) {
    data.output.forEach(item => {
      if (item.type === 'message' && item.role === 'assistant') {
        if (typeof item.content === 'string') {
          textContent += item.content + ' ';
        } else if (Array.isArray(item.content)) {
          item.content.forEach(part => {
            if (part.type === 'text') {
              textContent += part.text + ' ';
            }
          });
        }
      } else if (item.type === 'text') {
        textContent += item.text + ' ';
      }
    });
  } else if (data.choices && data.choices.length > 0 && data.choices[0].message) {
    textContent = data.choices[0].message.content || '';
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
