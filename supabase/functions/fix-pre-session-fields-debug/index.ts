import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Create a Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL") as string;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check for sample data
    const { data: samples, error: sampleError } = await supabase
      .from('agent_chat_users')
      .select('*')
      .limit(5);
    
    // Try to insert a test record with pre_session_fields
    const testData = {
      name: "Test User",
      email: "test_debug_" + Date.now() + "@example.com",
      phone: "555-1234",
      is_anonymous: false,
      pre_session_fields: { 
        test_field: "Test Value",
        industry: "Testing",
        debug_time: new Date().toISOString()
      }
    };
    
    const { data: insertResult, error: insertError } = await supabase
      .from('agent_chat_users')
      .insert(testData)
      .select();
    
    // Try to update an existing record
    let updateResult = null;
    let updateError = null;
    
    if (insertResult && insertResult.length > 0) {
      const { data, error } = await supabase
        .from('agent_chat_users')
        .update({
          pre_session_fields: { 
            updated_field: "Updated Value",
            update_time: new Date().toISOString()
          }
        })
        .eq('id', insertResult[0].id)
        .select();
        
      updateResult = data;
      updateError = error;
    }

    // Execute direct SQL to check table structure
    const { data: sqlResult, error: sqlError } = await supabase.rpc(
      'execute_sql',
      { 
        sql: `
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
          AND table_name = 'agent_chat_users'
        `
      }
    );
    
    // Return all the information we've gathered
    return new Response(JSON.stringify({
      message: "Database diagnostic information",
      sample_data: {
        data: samples,
        error: sampleError,
        count: samples ? samples.length : 0
      },
      test_insert: {
        data: insertResult,
        error: insertError
      },
      test_update: {
        data: updateResult,
        error: updateError
      },
      sql_check: {
        data: sqlResult,
        error: sqlError
      }
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500
    });
  }
}); 