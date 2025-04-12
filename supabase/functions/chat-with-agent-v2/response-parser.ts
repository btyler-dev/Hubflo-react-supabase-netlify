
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
  
  // Initialize the content variable
  let assistantContent = '';
  
  // Determine if we have function calls
  let hasFunctionCalls = false;
  let functionCallData = null;
  
  // Check for function calls in the response
  if (data.output) {
    // Log all output items to better understand the structure
    if (Array.isArray(data.output)) {
      data.output.forEach((item, index) => {
        console.log(`Output item ${index} type:`, item.type, "content:", item.content ? "present" : "missing");
      });
    } else {
      console.log("Output is not an array, structure:", JSON.stringify(data.output).substring(0, 100) + "...");
    }
    
    // Check if output is an array before filtering
    if (Array.isArray(data.output)) {
      // Look for function calls
      const functionCalls = data.output.filter(item => item.type === 'function_call');
      if (functionCalls.length > 0) {
        hasFunctionCalls = true;
        functionCallData = functionCalls[0]; // Just log the first one for now
        console.log("Found function call:", functionCallData.name);
      }
      
      // For text/message type responses
      const textItems = data.output.filter(item => 
        (item.type === 'message' && item.role === 'assistant') || 
        (item.type === 'text')
      );
      
      if (textItems.length > 0) {
        console.log(`Found ${textItems.length} text items in the response`);
        
        textItems.forEach(item => {
          if (item.type === 'message' && item.content) {
            // If it's a structured content array with text entries
            if (Array.isArray(item.content)) {
              const textContent = item.content
                .filter(part => part.type === 'text')
                .map(part => part.text)
                .join('');
              
              assistantContent += textContent;
              console.log("Parsed array content:", textContent.substring(0, 50) + "...");
            } else if (typeof item.content === 'string') {
              // Direct text content
              assistantContent += item.content;
              console.log("Parsed direct string content:", item.content.substring(0, 50) + "...");
            } else {
              console.log("Message content is not string or array, type:", typeof item.content);
            }
          } else if (item.type === 'text') {
            if (item.value) {
              assistantContent += item.value;
              console.log("Parsed text value:", item.value.substring(0, 50) + "...");
            } else if (item.text) {
              assistantContent += item.text;
              console.log("Parsed text field:", item.text.substring(0, 50) + "...");
            }
          }
        });
      } else {
        console.log("No text items found in the response");
      }
    } else {
      // Handle non-array output format
      console.log("Output is not an array, attempting to extract content directly");
      
      // Try to get content from direct properties
      if (data.output.content) {
        assistantContent = data.output.content;
        console.log("Using direct output.content:", assistantContent.substring(0, 50) + "...");
      }
    }
    
    // If no content was found, and there's a default 'content' at the top level
    if (!assistantContent && data.output.content) {
      console.log("Using fallback top-level content");
      assistantContent = data.output.content;
    }
  } else if (data.content) {
    // Handle simpler response format without output array
    assistantContent = data.content;
    console.log("Using top-level content field:", assistantContent.substring(0, 50) + "...");
  } else {
    console.log("No output array or content field found in the response");
    
    // Fallback: Check direct text property
    if (data.text) {
      if (typeof data.text === 'object' && data.text.value) {
        assistantContent = data.text.value;
        console.log("Using text.value as content");
      } else if (typeof data.text === 'string') {
        assistantContent = data.text;
        console.log("Using text string as content");
      }
    }
  }
  
  // If the response is from the function call without any text content,
  // create a default message
  if (!assistantContent && hasFunctionCalls) {
    assistantContent = `I processed your request using the ${functionCallData.name} function.`;
    console.log("Using function call default message");
  }
  
  // If after all attempts we still don't have content
  if (!assistantContent) {
    console.error("Failed to extract any assistant content from the response");
    console.error("Full response data:", JSON.stringify(data));
    assistantContent = "I'm sorry, I was unable to generate a proper response. Please try again.";
  }
  
  // Extract web search results if present
  if (Array.isArray(data.output)) {
    const webSearchItems = data.output.filter(item => item.type === 'web_search_call');
    if (webSearchItems && webSearchItems.length > 0) {
      // Process all web search calls and their results
      webSearchItems.forEach(searchItem => {
        console.log(`Processing web search results: ${searchItem.results?.length || 0} items`);
        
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
  
  // Check for conversation closing
  const conversationClosed = checkIfConversationClosed(data);
  console.log("Conversation closed:", conversationClosed);
  
  return { assistantContent, conversationClosed };
}

// Helper function to check if conversation was closed
function checkIfConversationClosed(data) {
  // Check for function calls that close the conversation
  if (Array.isArray(data.output)) {
    // Find function calls of type "function_call" with name "close_conversation"
    const closeFunctionCalls = data.output.filter(item => 
      item.type === 'function_call' && item.name === 'close_conversation'
    );
    
    if (closeFunctionCalls && closeFunctionCalls.length > 0) {
      console.log("Found close_conversation function call");
      return true;
    }
  }
  
  // Check for content in response to look for farewell phrases
  let textToCheck = '';
  
  // Get content from any text output
  if (Array.isArray(data.output)) {
    // Process all the output items to get text content
    data.output.forEach(item => {
      if (item.type === 'message' && item.role === 'assistant') {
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
      } else if (item.type === 'text' && item.value) {
        textToCheck += item.value + ' ';
      }
    });
  } else if (data.content) {
    textToCheck = data.content;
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
  
  const containsFarewell = textToCheck && farewellPhrases.some(phrase => 
    textToCheck.toLowerCase().includes(phrase.toLowerCase())
  );
  
  if (containsFarewell) {
    console.log("Found farewell phrase in text");
    return true;
  }
  
  return false;
}
