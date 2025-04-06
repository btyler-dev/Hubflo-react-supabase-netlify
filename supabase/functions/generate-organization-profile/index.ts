
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  organizationName?: string;
  websiteUrl?: string;
  websiteContent?: string;
}

interface OrganizationProfile {
  description?: string;
  business_overview?: string;
  services_overview?: string;
  general_instructions?: string;
  general_restrictions?: string;
  tone_of_voice?: string;
  brand_color?: string;
  contact_info?: {
    email?: string;
    phone?: string;
    website?: string;
  };
  knowledge_snippets?: Array<{
    title: string;
    content: string;
  }>;
  rules?: Array<{
    when_condition: string;
    then_action: string;
  }>;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    console.log("Received request to generate-organization-profile");
    
    // Parse request body
    const requestText = await req.text();
    console.log(`Request body raw text (first 500 chars): ${requestText.substring(0, 500)}`);
    
    let body: RequestBody;
    try {
      body = JSON.parse(requestText);
    } catch (e) {
      console.error("Failed to parse request body:", e);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Invalid JSON in request body", 
          details: e.message 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }
    
    const { organizationName, websiteUrl, websiteContent } = body;
    
    console.log("Received request with:", {
      organizationName,
      websiteUrlProvided: !!websiteUrl,
      websiteContentProvided: !!websiteContent,
      websiteContentLength: websiteContent?.length
    });

    // Validate input
    if (!organizationName && !websiteUrl && (!websiteContent || websiteContent.length < 50)) {
      console.error("Insufficient input for generating a profile");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Insufficient input for generating a profile. Please provide an organization name, website URL or website content." 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }
    
    // Check if content is too short
    if (websiteContent && websiteContent.length < 50) {
      console.error("Website content is too short to generate a meaningful profile");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Website content is too short to generate a meaningful profile. Please provide more content or try crawling your website again." 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // Get OpenAI API key from environment
    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiApiKey) {
      console.error("OpenAI API key is not configured");
      return new Response(
        JSON.stringify({ success: false, error: "OpenAI API key is not configured" }),
        { 
          status: 500, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }
    
    // Prepare the prompt
    const prompt = `
    You are an assistant that helps create organization profiles based on website content or organization name.
    
    Organization Name: ${organizationName || "Not provided"}
    Website URL: ${websiteUrl || "Not provided"}
    
    Website Content:
    ${websiteContent || "Not provided"}
    
    Based on the above information, please generate a comprehensive organization profile with the following sections:
    1. A brief description (2-3 sentences)
    2. Business overview (1-2 paragraphs)
    3. Services overview (1-2 paragraphs)
    4. General instructions for AI (how AI agents should represent this organization)
    5. General restrictions for AI (what AI agents should avoid)
    6. Tone of voice (formal, casual, friendly, professional, etc.)
    7. Suggested brand color (hex code)
    8. Contact information (extract email, phone, website if available)
    9. 5-10 knowledge snippets (title and content pairs that capture key information)
    10. 3-5 rules (when/then pairs for handling common situations)
    
    Return the result as a JSON object with these keys: description, business_overview, services_overview, general_instructions, general_restrictions, tone_of_voice, brand_color, contact_info (object with email, phone, website), knowledge_snippets (array of objects with title and content), rules (array of objects with when_condition and then_action).
    `;
    
    console.log("Making request to OpenAI API with model: gpt-4o");
    
    try {
      // Make request to OpenAI API
      const openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [
            { 
              role: "system", 
              content: "You are an AI that generates organization profiles based on website content or organization names." 
            },
            { role: "user", content: prompt }
          ],
          temperature: 0.7,
        }),
      });
      
      console.log(`OpenAI API response status: ${openaiResponse.status}`);
      
      const responseText = await openaiResponse.text();
      console.log(`OpenAI API raw response (first 500 chars): ${responseText.substring(0, 500)}`);
      
      if (!openaiResponse.ok) {
        console.error(`OpenAI API error: ${openaiResponse.status} - ${responseText}`);
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `OpenAI API error: ${openaiResponse.status}`,
            details: responseText
          }),
          { 
            status: 502, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }
      
      let jsonResponse: any;
      try {
        jsonResponse = JSON.parse(responseText);
        console.log("OpenAI API response successfully parsed as JSON");
      } catch (e) {
        console.error("Failed to parse OpenAI response as JSON:", e);
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: "Failed to parse OpenAI response", 
            details: e.message,
            raw_response: responseText.substring(0, 1000) // Limit the response to avoid sending too much data
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }
      
      const aiContent = jsonResponse.choices[0]?.message?.content;
      if (!aiContent) {
        console.error("No content in OpenAI response");
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: "No content in OpenAI response",
            raw_response: JSON.stringify(jsonResponse)
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }
      
      console.log(`AI content received (first 500 chars): ${aiContent.substring(0, 500)}`);
      
      // Parse the AI's response
      let parsedProfile: OrganizationProfile;
      try {
        parsedProfile = JSON.parse(aiContent);
      } catch (e) {
        console.error("Failed to parse AI response as JSON:", e);
        console.log("Raw AI content:", aiContent);
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: "Failed to parse AI response as JSON",
            details: e.message,
            raw_response: aiContent 
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }
      
      console.log("Successfully generated organization profile");
      
      return new Response(
        JSON.stringify({ ...parsedProfile, success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (error) {
      console.error("Error processing OpenAI request:", error);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Error processing AI request",
          details: error.message 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: "An unexpected error occurred",
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
