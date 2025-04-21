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

interface CrawlResponse {
  success: boolean;
  status?: string;
  completed?: number;
  total?: number;
  creditsUsed?: number;
  expiresAt?: string;
  data?: any[];
  error?: string;
  details?: string;
}

async function crawlWebsite(url: string): Promise<{ success: boolean; content?: string; error?: string }> {
  console.log(`Starting crawl for URL: ${url}`);
  
  try {
    // Make sure the URL is properly formatted
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    // Initiate the crawl using firecrawl-crawl edge function
    const firecrawlApiKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!firecrawlApiKey) {
      console.error("FIRECRAWL_API_KEY is not configured in edge function secrets");
      return { success: false, error: "Firecrawl API key is not configured" };
    }
    
    console.log(`Calling firecrawl-crawl with URL: ${url}`);
    
    // Set up the request with the correct project ID
    const projectId = Deno.env.get("SUPABASE_URL")?.match(/https:\/\/([^.]+)/)?.[1] || "gvaimfxjrywshlnkxrbi";
    const crawlResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/firecrawl-crawl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")}`
      },
      body: JSON.stringify({ url, limit: 10 })
    });
    
    console.log(`Firecrawl crawl status: ${crawlResponse.status}`);
    
    if (!crawlResponse.ok) {
      const errorText = await crawlResponse.text();
      console.error(`Firecrawl crawl failed: ${crawlResponse.status} - ${errorText}`);
      return { success: false, error: `Failed to crawl website: ${errorText}` };
    }
    
    const crawlResult = await crawlResponse.json();
    
    if (!crawlResult.success) {
      console.error(`Crawl initiation failed: ${crawlResult.error}`);
      return { success: false, error: crawlResult.error || "Failed to initiate website crawl" };
    }
    
    console.log(`Crawl initiated successfully, ID: ${crawlResult.id}`);
    
    // Poll for crawl completion
    let isCompleted = false;
    let attempts = 0;
    const maxAttempts = 15;
    let finalResult: CrawlResponse | null = null;
    
    while (!isCompleted && attempts < maxAttempts) {
      console.log(`Polling crawl status for ID: ${crawlResult.id}, attempt ${attempts + 1}/${maxAttempts}`);
      
      const statusResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/firecrawl-status/${crawlResult.id}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")}`
        }
      });
      
      if (!statusResponse.ok) {
        const errorText = await statusResponse.text();
        console.error(`Status check failed: ${statusResponse.status} - ${errorText}`);
        return { success: false, error: `Failed to check crawl status: ${errorText}` };
      }
      
      const statusResult = await statusResponse.json();
      console.log(`Crawl status: ${statusResult.status}, ${statusResult.completed}/${statusResult.total}`);
      
      if (statusResult.status === 'completed') {
        console.log('Crawl completed successfully');
        finalResult = statusResult;
        isCompleted = true;
        break;
      }
      
      if (statusResult.status === 'failed') {
        console.error(`Crawl failed: ${statusResult.error || "Unknown error"}`);
        return { success: false, error: `Crawl failed: ${statusResult.error || "Unknown error"}` };
      }
      
      // Wait before polling again
      await new Promise(resolve => setTimeout(resolve, 2000));
      attempts++;
    }
    
    if (attempts >= maxAttempts) {
      return { success: false, error: "Timeout while waiting for crawl to complete" };
    }
    
    if (!finalResult || !finalResult.data || finalResult.data.length === 0) {
      return { success: false, error: "Crawl completed but no data was returned" };
    }
    
    // Extract markdown content from all crawled pages
    const allContent = finalResult.data
      .filter(item => item.markdown)
      .map(item => item.markdown)
      .join("\n\n---\n\n");
    
    if (!allContent || allContent.length < 50) {
      return { success: false, error: "Insufficient content extracted from website" };
    }
    
    console.log(`Content extracted successfully, length: ${allContent.length}`);
    
    return { success: true, content: allContent };
    
  } catch (error) {
    console.error(`Error during crawl: ${error instanceof Error ? error.message : error}`);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to connect to Firecrawl API" 
    };
  }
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
    
    let { organizationName, websiteUrl, websiteContent } = body;
    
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
    
    // If website URL is provided but no content, crawl the website
    if (websiteUrl && (!websiteContent || websiteContent.length < 50)) {
      console.log(`No website content provided, attempting to crawl ${websiteUrl}`);
      
      const crawlResult = await crawlWebsite(websiteUrl);
      
      if (!crawlResult.success) {
        console.error(`Website crawl failed: ${crawlResult.error}`);
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `Failed to crawl website: ${crawlResult.error}` 
          }),
          { 
            status: 400, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }
      
      websiteContent = crawlResult.content;
      console.log(`Website content successfully crawled, length: ${websiteContent?.length}`);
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
    
    Important: Don't include any markdown formatting like \`\`\`json or similar. Return only the raw JSON object.
    `;
    
    console.log("Making request to OpenAI API with model: gpt-4o");
    
    try {
      // Make request to OpenAI API using the Responses API instead of Chat Completions
      const openaiResponse = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o",
          input: prompt,
          text: {
            format: {
              type: "json_object"
            }
          },
          temperature: 0.7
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
      
      // Extract content from the Responses API format
      const assistantMessage = jsonResponse.output?.find(item => 
        item.type === 'message' && item.role === 'assistant'
      );
      
      if (!assistantMessage) {
        console.error("No assistant message in OpenAI response");
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: "No assistant message in OpenAI response",
            raw_response: JSON.stringify(jsonResponse)
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }
      
      const textContent = assistantMessage.content?.find(content => 
        content.type === 'output_text'
      );
      
      const aiContent = textContent?.text || '';
      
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
      
      // Parse the AI's response, handling potential markdown code block formatting
      let parsedProfile: OrganizationProfile;
      try {
        // Check if the response starts with markdown code block markers and clean if needed
        let cleanedContent = aiContent;
        
        // Remove markdown code block formatting if present
        const codeBlockRegex = /^```(?:json)?\s*([\s\S]*?)```$/;
        const match = cleanedContent.match(codeBlockRegex);
        if (match) {
          cleanedContent = match[1].trim();
          console.log("Removed markdown code block formatting from response");
        }
        
        parsedProfile = JSON.parse(cleanedContent);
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
