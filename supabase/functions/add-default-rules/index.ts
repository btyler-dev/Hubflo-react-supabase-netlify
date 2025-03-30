
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create a Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the organization ID from the request
    const { organization_id } = await req.json();
    if (!organization_id) {
      return new Response(
        JSON.stringify({ error: "Organization ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Adding default rules for organization: ${organization_id}`);

    // Get all active seed rules
    const { data: seedRules, error: seedRulesError } = await supabase
      .from("seed_rules")
      .select("*")
      .eq("is_active", true);

    if (seedRulesError) {
      console.error("Error fetching seed rules:", seedRulesError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch seed rules", details: seedRulesError }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${seedRules.length} seed rules to add`);

    // Check if organization exists
    const { data: orgData, error: orgError } = await supabase
      .from("organizations")
      .select("id")
      .eq("id", organization_id)
      .maybeSingle();

    if (orgError || !orgData) {
      console.error("Error finding organization:", orgError);
      return new Response(
        JSON.stringify({ error: "Organization not found", details: orgError }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Insert the rules for the organization
    const rulesToInsert = seedRules.map(rule => ({
      organization_id,
      when_condition: rule.when_condition,
      then_action: rule.then_action
    }));

    const { data: insertedRules, error: insertError } = await supabase
      .from("rules")
      .insert(rulesToInsert)
      .select();

    if (insertError) {
      console.error("Error inserting rules:", insertError);
      return new Response(
        JSON.stringify({ error: "Failed to add default rules", details: insertError }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Successfully added ${insertedRules.length} default rules`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Added ${insertedRules.length} default rules to organization`,
        rules: insertedRules
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(
      JSON.stringify({ error: "Server error", details: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
