
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { DOMParser } from 'https://deno.land/x/deno_dom/deno-dom-wasm.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Parse request body
    const { organizationName, websiteUrl, websiteContent } = await req.json()
    
    console.log("Received request with:", { 
      organizationName, 
      websiteUrlProvided: !!websiteUrl, 
      websiteContentProvided: !!websiteContent,
      websiteContentLength: websiteContent ? websiteContent.length : 0
    });
    
    // Use provided websiteContent if available, otherwise extract from website
    let content = websiteContent
    if (!content && websiteUrl) {
      console.log("No content provided, attempting to extract from URL:", websiteUrl);
      content = await extractWebsiteContent(websiteUrl)
      console.log("Content extracted from URL, length:", content ? content.length : 0);
    }
    
    if (!content) {
      console.error("No website content provided and failed to extract content from URL");
      return new Response(
        JSON.stringify({ error: "No website content provided and failed to extract content from URL" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (content.length < 100) {
      console.error("Website content is too short to generate a meaningful profile");
      return new Response(
        JSON.stringify({ error: "Website content is too short to generate a meaningful profile. Please provide more content." }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    
    // Call OpenAI to analyze the content
    const organizationProfile = await generateOrganizationProfile(organizationName, content)
    
    console.log("Successfully generated organization profile with:", {
      profileGenerated: !!organizationProfile,
      knowledgeSnippetsCount: organizationProfile?.knowledge_snippets?.length || 0,
      rulesCount: organizationProfile?.rules?.length || 0,
      contactInfoProvided: !!organizationProfile?.contact_info,
      contactEmail: organizationProfile?.contact_info?.email || "none",
      contactPhone: organizationProfile?.contact_info?.phone || "none"
    });
    
    return new Response(
      JSON.stringify(organizationProfile),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error("Error in generate-organization-profile:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function extractWebsiteContent(url) {
  try {
    // Basic website scraping logic
    const response = await fetch(url)
    const html = await response.text()
    
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    
    // Extract text content from main content areas
    const contentElements = doc.querySelectorAll('main, article, section, p, h1, h2, h3, h4, h5, h6, li')
    let content = ''
    
    contentElements.forEach(element => {
      content += element.textContent + '\n'
    })
    
    // Limit content length to avoid token limits
    return content.trim().substring(0, 15000);
  } catch (error) {
    console.error("Error extracting website content:", error);
    return "Failed to extract website content: " + error.message;
  }
}

async function generateOrganizationProfile(organizationName, websiteContent) {
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
  if (!openaiApiKey) {
    throw new Error("OpenAI API key is not configured");
  }
  
  const toolDefinition = {
    name: "fillOrganizationProfile",
    description: "Generate organization profile data based on website content",
    parameters: {
      type: "object",
      properties: {
        description: {
          type: "string",
          description: "A concise description of the organization (1-2 sentences)"
        },
        business_overview: {
          type: "string",
          description: "Comprehensive information about the company, including history, mission, vision, and key differentiators (2-3 paragraphs)"
        },
        services_overview: {
          type: "string",
          description: "Detailed description of the products or services offered by the organization (1-2 paragraphs)"
        },
        contact_info: {
          type: "object",
          properties: {
            email: {
              type: "string",
              description: "Business email address extracted from the website"
            },
            phone: {
              type: "string",
              description: "Business phone number extracted from the website"
            },
            scheduling_link: {
              type: "string",
              description: "Booking/calendar link if available on the website"
            }
          }
        },
        general_instructions: {
          type: "string",
          description: "Default instructions for how AI agents should represent this organization when speaking directly to clients (1-2 paragraphs). Focus on how the AI should represent the company values and approach to customer service."
        },
        general_restrictions: {
          type: "string",
          description: "Default limitations for client-facing AI agents, including topics to avoid, information they should not provide, and disclaimers (e.g., never guarantee results, never provide legal advice unless explicitly qualified, etc.)"
        },
        tone_of_voice: {
          type: "string",
          description: "The recommended communication style (e.g., professional, friendly, casual, formal) based on the website's tone that the client-facing AI should adopt"
        },
        brand_color: {
          type: "string",
          description: "Primary brand color in hex format if detectable from website information. If not directly detectable, provide a color that aligns with the industry standards or the sentiment of the organization"
        },
        knowledge_snippets: {
          type: "array",
          description: "Key information from the website broken down into small, focused, digestible knowledge snippets. Create at least 5-7 snippets, and include specific snippets for: team information, customer reviews/testimonials, contact information/how to reach out, and one snippet for each blog article found. Each snippet should be a small chunk of website content that would be useful when responding to user queries.",
          items: {
            type: "object",
            properties: {
              title: {
                type: "string",
                description: "Clear and concise title for the knowledge snippet that accurately reflects its content"
              },
              content: {
                type: "string",
                description: "Detailed content of the knowledge snippet (1-3 paragraphs). This should be comprehensive enough to provide valuable information when referenced in conversations with users."
              }
            }
          }
        },
        rules: {
          type: "array",
          description: "Conditional rules for how the AI should respond in specific scenarios",
          items: {
            type: "object",
            properties: {
              when_condition: {
                type: "string",
                description: "The condition that triggers this rule (starts with 'If...')"
              },
              then_action: {
                type: "string",
                description: "The action or response the AI should take when the condition is met"
              }
            }
          }
        }
      },
      required: ["description", "business_overview", "services_overview", "general_instructions", "general_restrictions", "tone_of_voice", "brand_color", "knowledge_snippets", "rules"]
    }
  };

  try {
    console.log("Making OpenAI API request...");
    
    // Create the request payload for the /v1/chat/completions endpoint
    const requestPayload = {
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an AI expert specializing in creating AI agent configurations. Your task is to analyze website content and extract/generate appropriate information for a client-facing organization's AI assistant system. This AI assistant will directly communicate with customers/clients, so make sure the guidance is appropriate for customer interactions."
        },
        {
          role: "user",
          content: `Organization Name: ${organizationName}

Website Content:
${websiteContent}

Generate a comprehensive organization profile based on this information. This profile will be used to configure an AI agent that will be client-facing and respond directly to customers/clients.

IMPORTANT:
1. Extract contact details if present - be THOROUGH when looking for email addresses and phone numbers
2. Create thoughtful default instructions and restrictions for client-facing AI agents
3. The general_restrictions MUST include appropriate disclaimers like "never guarantee results" and other relevant industry-specific limitations
4. Identify or suggest an appropriate tone of voice based on the website content
5. For brand color, identify the primary color from the website, or if not possible, suggest a color appropriate for the industry
6. For knowledge snippets:
   - Create at least 5-7 focused snippets that contain small, valuable chunks of website content
   - Each snippet must have a descriptive title and comprehensive content (1-3 paragraphs)
   - Include specific snippets about: team information, customer reviews/testimonials, contact info/how to reach out
   - If blog articles are found, create one dedicated knowledge snippet for each article
   - Ensure snippets are valuable for responding to customer queries
7. Create 3-5 if-then rules for how the AI should respond in specific customer interaction scenarios
8. If specific information is not available, generate appropriate content based on the industry, tone, and style of the website

Be comprehensive in your response as this will directly impact how AI agents represent this organization to clients.`
        }
      ],
      functions: [
        {
          name: "fillOrganizationProfile",
          description: "Generate organization profile data based on website content",
          parameters: toolDefinition.parameters
        }
      ],
      function_call: { name: "fillOrganizationProfile" }
    };
    
    // Log request length for debugging
    console.log(`Request payload length: ${JSON.stringify(requestPayload).length} characters`);
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestPayload)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`OpenAI API responded with ${response.status}: ${errorText}`);
      throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
    }
    
    // Debug log the raw response
    const rawResponse = await response.text();
    console.log("Raw API response length:", rawResponse.length);
    
    // Parse the response as JSON
    const data = JSON.parse(rawResponse);
    
    // Debug log the parsed response structure
    console.log("Response structure:", {
      id: data.id,
      model: data.model,
      choices_count: data.choices?.length || 0,
      usage: data.usage
    });
    
    // Extract the function call arguments from the response
    if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.function_call) {
      const functionCall = data.choices[0].message.function_call;
      
      if (functionCall && functionCall.arguments) {
        try {
          const parsedArguments = JSON.parse(functionCall.arguments);
          console.log("Successfully parsed function arguments");
          
          // Validate critical fields
          if (!parsedArguments.description) {
            console.warn("Warning: No description was generated");
          }
          
          if (!parsedArguments.business_overview) {
            console.warn("Warning: No business overview was generated");
          }
          
          // Validate contact info
          if (!parsedArguments.contact_info || 
              (!parsedArguments.contact_info.email && !parsedArguments.contact_info.phone)) {
            console.warn("Warning: No or incomplete contact info was generated");
          } else {
            console.log("Contact info generated:", {
              email: parsedArguments.contact_info.email || "none",
              phone: parsedArguments.contact_info.phone || "none",
              scheduling_link: parsedArguments.contact_info.scheduling_link || "none"
            });
          }
          
          // Log snippets and rules for debugging
          if (parsedArguments.knowledge_snippets && parsedArguments.knowledge_snippets.length > 0) {
            console.log(`Generated ${parsedArguments.knowledge_snippets.length} knowledge snippets`);
            parsedArguments.knowledge_snippets.forEach((snippet, i) => {
              console.log(`Snippet ${i+1}: ${snippet.title}`);
            });
          } else {
            console.warn("Warning: No knowledge snippets were generated");
          }
          
          if (parsedArguments.rules && parsedArguments.rules.length > 0) {
            console.log(`Generated ${parsedArguments.rules.length} rules`);
            parsedArguments.rules.forEach((rule, i) => {
              console.log(`Rule ${i+1}: ${rule.when_condition}`);
            });
          } else {
            console.warn("Warning: No rules were generated");
          }
          
          // Ensure contact_info is an object
          if (!parsedArguments.contact_info) {
            parsedArguments.contact_info = {};
          }
          
          // Ensure knowledge_snippets and rules are arrays
          if (!Array.isArray(parsedArguments.knowledge_snippets)) {
            parsedArguments.knowledge_snippets = [];
          }
          
          if (!Array.isArray(parsedArguments.rules)) {
            parsedArguments.rules = [];
          }
          
          return parsedArguments;
        } catch (parseError) {
          console.error("Error parsing function arguments:", parseError);
          throw new Error(`Failed to parse function arguments: ${parseError.message}`);
        }
      } else {
        console.error("Function call found but arguments missing or invalid");
        throw new Error("Function call arguments not found in response");
      }
    } else {
      console.error("No valid function call found in response");
      throw new Error("Function call output not found in response");
    }
  } catch (error) {
    console.error("Error generating organization profile:", error);
    throw new Error(`Failed to generate organization profile: ${error.message}`);
  }
}
