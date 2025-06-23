import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import { corsHeaders } from "../_shared/cors.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

const supabaseClient = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }

  try {
    const { organizationId } = await req.json();

    if (!organizationId) {
      return new Response(
        JSON.stringify({ error: "Organization ID is required" }),
        {
          status: 400,
          headers: corsHeaders,
        },
      );
    }

    // Fetch organization data with onboarding profile
    const { data: organization, error: orgError } = await supabaseClient
      .from("organizations")
      .select(
        `
        *,
        industries (
          name,
          emoji
        )
      `,
      )
      .eq("id", organizationId)
      .single();

    if (orgError || !organization) {
      throw new Error("Organization not found");
    }

    // Extract onboarding data
    const profile = organization.onboarding_profile || {};
    const industryName = organization.industries?.name || "your industry";

    // Build context for the AI prompt
    const companyName = organization.name || "your company";
    const companySize = organization.company_size || "not specified";
    const userRole = profile.user_role || "business owner";
    const mainObjectives = profile.main_objectives || [];
    const leadVolume = profile.lead_volume || "not specified";
    const contactMethods = profile.contact_methods || [];
    const instantAnswer = profile.instant_answer_available || "not specified";
    const crmSystems = profile.crm_systems || [];
    const dailyVolume = profile.daily_contact_volume || "not specified";
    const website = organization.website || "their website";

    // Create personalized prompt
    const prompt = `You are one of the Hubflo AI agents speaking directly to a potential customer. Based on their business information, create a compelling, personalized pitch that speaks directly to their specific situation.

Business Context:
- Company name: ${companyName}
- Company size: ${companySize}
- Industry: ${industryName}
- Role: ${userRole}
- Main objectives: ${mainObjectives.join(", ") || "business growth"}
- Monthly leads: ${leadVolume}
- Contact methods: ${contactMethods.join(", ") || "various methods"}
- Can customers get instant answers: ${instantAnswer}
- CRM/Systems: ${crmSystems.join(", ") || "basic tools"}
- Daily contact volume: ${dailyVolume}
- Website: ${website}

Instructions:
- Start EXACTLY with "Thank you for this context. **Hubflo AI agents can [specific benefit for their business/industry]**"
- Write in VERY SHORT paragraphs (1-2 sentences max per paragraph with line breaks between)
- Use "We" throughout like you're one of the AI agents speaking
- Use **bold** for key benefits and important points (at least 3-4 bold phrases)
- Include 2-3 relevant emojis throughout
- Keep total length under 150 words
- Be conversational, human, and dynamic - not corporate or salesy
- NEVER say just "Hubflo" - always say "Hubflo AI agents"
- Give SPECIFIC, concrete examples relevant to their industry (not generic benefits)
- Reference their exact company name, company size, industry, and pain points when possible
- End with excitement about what they'll achieve

Example structure:
Thank you for this context. **Hubflo AI agents can [specific benefit]** 🚀

**We can [specific action 1], [specific action 2], and [specific action 3].** This means [specific outcome].

With [reference their context], our AI ensures [specific benefit]. 💪

Ready to [specific call to action]? ✨

Industry-specific examples to include:
- Real estate: "engage with website visitors 24/7, qualify them, answer questions about properties, suggest listings from your MLS, book viewings"
- Legal: "qualify potential clients instantly, answer common legal questions, schedule consultations, collect case details"
- Healthcare: "handle appointment scheduling, answer health questions, collect patient information, triage inquiries"
- E-commerce: "assist customers with product questions, process orders, handle returns, recommend products"
- Insurance: "qualify leads, provide instant quotes, explain policies, schedule appointments"
- Finance: "pre-qualify leads, answer questions about services, schedule consultations, collect financial information"
- Consulting: "qualify prospects, answer service questions, schedule discovery calls, collect project details"

Make it feel personal and specific to their exact situation.`;

    // Call OpenAI API with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const openaiResponse = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o",
            messages: [
              {
                role: "user",
                content: prompt,
              },
            ],
            max_tokens: 300,
            temperature: 0.7,
          }),
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);

      if (!openaiResponse.ok) {
        let errorMessage = `OpenAI API error: ${openaiResponse.status} ${openaiResponse.statusText}`;
        try {
          const errorBody = await openaiResponse.text();
          if (errorBody) {
            errorMessage += ` - ${errorBody}`;
          }
        } catch (e) {
          // Ignore error reading body
        }
        throw new Error(errorMessage);
      }

      const openaiData = await openaiResponse.json();
      const generatedPitch = openaiData.choices[0]?.message?.content;

      if (!generatedPitch) {
        throw new Error(
          "Failed to generate pitch content - no content in response",
        );
      }

      return new Response(
        JSON.stringify({
          message: generatedPitch.trim(),
          success: true,
        }),
        {
          status: 200,
          headers: corsHeaders,
        },
      );
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === "AbortError") {
        console.error("OpenAI API request timed out");
        return errorResponse({
          fileName: "generate-onboarding-pitch/index.ts",
          functionName: "handler",
          status: 504,
          details: error,
        });
      }
      throw error;
    }
  } catch (error) {
    // Return fallback message on error
    const fallbackMessage = `Thank you for this context. **Hubflo AI agents can transform your business operations** 🚀\n\n**We can help capture more leads, provide instant responses to your customers, and integrate seamlessly with your current workflow.** This means more qualified prospects and more time for you to focus on growing your business.\n\nReady to unlock the power of AI for your business? ✨`;
    return new Response(
      JSON.stringify({
        message: fallbackMessage,
        success: true,
        fallback: true,
      }),
      {
        status: 200,
        headers: corsHeaders,
      },
    );
  }
});
