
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
    const { organizationName, websiteUrl } = await req.json()
    
    // Extract content from website
    const websiteContent = await extractWebsiteContent(websiteUrl)
    
    // Call OpenAI to analyze the content
    const organizationProfile = await generateOrganizationProfile(organizationName, websiteContent)
    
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
          description: "Default instructions for how AI agents should represent this organization (1-2 paragraphs)"
        },
        general_restrictions: {
          type: "string",
          description: "Default limitations for AI agents, including topics to avoid and information they should not provide"
        },
        tone_of_voice: {
          type: "string",
          description: "The recommended communication style (e.g., professional, friendly, casual, formal) based on the website's tone"
        },
        brand_color: {
          type: "string",
          description: "Primary brand color in hex format if detectable from website information"
        }
      },
      required: ["description", "business_overview", "services_overview", "general_instructions", "general_restrictions", "tone_of_voice"]
    }
  };

  try {
    console.log("Making OpenAI API request...");
    
    // Create the request payload for the /v1/responses endpoint
    const requestPayload = {
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an AI expert specializing in creating AI agent configurations. Your task is to analyze website content and extract/generate appropriate information for an organization's AI system."
        },
        {
          role: "user",
          content: `Organization Name: ${organizationName}\n\nWebsite Content:\n${websiteContent}\n\nGenerate a comprehensive organization profile based on this information. Extract contact details if present, and create thoughtful default instructions and restrictions for the organization's AI agents. If specific information is not available, generate appropriate content based on the industry, tone, and style of the website.`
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
    
    // Debug log the request payload
    console.log("Request payload:", JSON.stringify(requestPayload).substring(0, 500) + "...");
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestPayload)
    });
    
    // Debug log the raw response
    const rawResponse = await response.text();
    console.log("Raw API response:", rawResponse.substring(0, 500) + "...");
    
    // Parse the response as JSON
    const data = JSON.parse(rawResponse);
    
    // Debug log the parsed response
    console.log("Parsed API response object keys:", Object.keys(data));
    if (data.choices && data.choices.length > 0) {
      console.log("First choice object keys:", Object.keys(data.choices[0]));
      if (data.choices[0].message) {
        console.log("Message object keys:", Object.keys(data.choices[0].message));
        if (data.choices[0].message.function_call) {
          console.log("Function call:", JSON.stringify(data.choices[0].message.function_call).substring(0, 100) + "...");
        }
      }
    }
    
    // Extract the function call arguments from the response
    if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.function_call) {
      const functionCall = data.choices[0].message.function_call;
      
      if (functionCall && functionCall.arguments) {
        try {
          const parsedArguments = JSON.parse(functionCall.arguments);
          console.log("Successfully parsed function arguments");
          return parsedArguments;
        } catch (parseError) {
          console.error("Error parsing function arguments:", parseError);
          throw new Error(`Failed to parse function arguments: ${parseError.message}`);
        }
      } else {
        console.error("Function call found but arguments missing or invalid");
        console.log("Function call details:", JSON.stringify(functionCall).substring(0, 500) + "...");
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
