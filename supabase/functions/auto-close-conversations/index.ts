
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase credentials');
    }

    console.log("Starting auto-close check for inactive conversations");
    
    // Calculate the cutoff time (10 minutes ago)
    const now = new Date();
    const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
    const cutoffTime = tenMinutesAgo.toISOString();
    
    console.log(`Looking for conversations inactive since: ${cutoffTime}`);

    // Find open conversations with last activity older than the cutoff time
    const { data: inactiveConversations, error: fetchError } = await fetch(
      `${supabaseUrl}/rest/v1/conversations?select=id,updated_at&state=eq.open&updated_at=lt.${encodeURIComponent(cutoffTime)}`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        }
      }
    ).then(res => res.json());

    if (fetchError) {
      console.error("Error fetching inactive conversations:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${inactiveConversations?.length || 0} inactive conversations to close`);

    // No inactive conversations to process
    if (!inactiveConversations || inactiveConversations.length === 0) {
      return new Response(
        JSON.stringify({ message: "No inactive conversations to close" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Close each inactive conversation
    const results = [];
    for (const conversation of inactiveConversations) {
      console.log(`Auto-closing conversation ${conversation.id} (last active: ${conversation.updated_at})`);
      
      // Update conversation state to completed
      const updateResult = await fetch(
        `${supabaseUrl}/rest/v1/conversations?id=eq.${conversation.id}`,
        {
          method: 'PATCH',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            state: 'completed',
            updated_at: now.toISOString()
          })
        }
      );
      
      if (!updateResult.ok) {
        const errorText = await updateResult.text();
        console.error(`Failed to update conversation ${conversation.id}:`, errorText);
        results.push({ id: conversation.id, success: false, error: errorText });
      } else {
        // Add a system message about auto-closing
        const messageResult = await fetch(
          `${supabaseUrl}/rest/v1/messages`,
          {
            method: 'POST',
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
              'Content-Type': 'application/json',
              'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
              conversation_id: conversation.id,
              content: "This conversation has been automatically closed due to 10 minutes of inactivity.",
              role: 'system',
              created_at: now.toISOString()
            })
          }
        );
        
        if (!messageResult.ok) {
          console.warn(`Added closing state but failed to add system message to conversation ${conversation.id}`);
        }
        
        results.push({ id: conversation.id, success: true });
      }
    }

    return new Response(
      JSON.stringify({ 
        message: `Processed ${inactiveConversations.length} inactive conversations`,
        results 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error("Error in auto-close-conversations function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "An unexpected error occurred" }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
