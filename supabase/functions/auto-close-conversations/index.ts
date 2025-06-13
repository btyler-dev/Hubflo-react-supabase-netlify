import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    console.log("AUTO-CLOSE: Handling CORS preflight request");
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log(
      "AUTO-CLOSE: Function execution started at",
      new Date().toISOString()
    );

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      console.error(
        "AUTO-CLOSE: Missing required environment variables - SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
      );
      throw new Error("Missing Supabase credentials");
    }

    console.log(
      "AUTO-CLOSE: Starting auto-close check for inactive external conversations (excluding internal users)"
    );

    // Calculate the cutoff time (10 minutes ago - TEMPORARY FOR TESTING)
    const now = new Date();
    const threeMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
    const cutoffTime = threeMinutesAgo.toISOString();

    console.log(
      `AUTO-CLOSE: Looking for conversations inactive since: ${cutoffTime}`
    );
    console.log(`AUTO-CLOSE: Current time is: ${now.toISOString()}`);

    // Find open conversations with last activity older than the cutoff time
    // Only target external conversations (agent_chat_user_id IS NOT NULL)
    // Exclude internal conversations (user_id IS NOT NULL)
    const requestUrl = `${supabaseUrl}/rest/v1/conversations?select=id,updated_at,agent_id,user_id,agent_chat_user_id&state=eq.open&updated_at=lt.${encodeURIComponent(
      cutoffTime
    )}&agent_chat_user_id=not.is.null&user_id=is.null`;
    console.log(
      `AUTO-CLOSE: Fetching inactive external conversations (excluding internal users) with URL: ${requestUrl}`
    );

    const fetchResponse = await fetch(requestUrl, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });

    if (!fetchResponse.ok) {
      const fetchErrorText = await fetchResponse.text();
      console.error(
        `AUTO-CLOSE: Failed to fetch inactive conversations. Status: ${fetchResponse.status}, Error: ${fetchErrorText}`
      );
      throw new Error(
        `Failed to fetch inactive conversations: ${fetchErrorText}`
      );
    }

    const inactiveConversations = await fetchResponse.json();
    console.log(
      `AUTO-CLOSE: Found ${
        inactiveConversations?.length || 0
      } inactive external conversations to close (internal user conversations excluded)`
    );

    if (inactiveConversations?.length > 0) {
      console.log(
        "AUTO-CLOSE: Conversation IDs to close:",
        inactiveConversations.map((c) => ({
          id: c.id,
          last_active: c.updated_at,
          inactive_for: `${Math.round(
            (now.getTime() - new Date(c.updated_at).getTime()) / 1000 / 60
          )} minutes`,
          agent_id: c.agent_id,
        }))
      );
    }

    // No inactive conversations to process
    if (!inactiveConversations || inactiveConversations.length === 0) {
      console.log(
        "AUTO-CLOSE: No inactive conversations found, returning early"
      );
      return new Response(
        JSON.stringify({ message: "No inactive conversations to close" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Close each inactive conversation
    const results = [];
    for (const conversation of inactiveConversations) {
      console.log(
        `AUTO-CLOSE: Processing conversation ${conversation.id} (last active: ${conversation.updated_at})`
      );

      // Calculate inactivity duration
      const inactivityMs =
        now.getTime() - new Date(conversation.updated_at).getTime();
      const inactivityMinutes = Math.round(inactivityMs / 1000 / 60);
      console.log(
        `AUTO-CLOSE: Conversation ${conversation.id} has been inactive for ${inactivityMinutes} minutes`
      );

      // Update conversation state to completed
      console.log(
        `AUTO-CLOSE: Updating conversation ${conversation.id} state to 'completed'`
      );
      const updateResult = await fetch(
        `${supabaseUrl}/rest/v1/conversations?id=eq.${conversation.id}`,
        {
          method: "PATCH",
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            state: "completed",
            updated_at: now.toISOString(),
          }),
        }
      );

      if (!updateResult.ok) {
        const errorText = await updateResult.text();
        console.error(
          `AUTO-CLOSE: Failed to update conversation ${conversation.id}. Status: ${updateResult.status}, Error: ${errorText}`
        );
        results.push({ id: conversation.id, success: false, error: errorText });
      } else {
        console.log(
          `AUTO-CLOSE: Successfully updated conversation ${conversation.id} to 'completed' state`
        );

        // Add a system message about auto-closing
        console.log(
          `AUTO-CLOSE: Adding system message to conversation ${conversation.id}`
        );
        const messageResult = await fetch(`${supabaseUrl}/rest/v1/messages`, {
          method: "POST",
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            conversation_id: conversation.id,
            content:
              "This conversation has been automatically closed due to 10 minutes of inactivity.",
            role: "system",
            created_at: now.toISOString(),
          }),
        });

        if (!messageResult.ok) {
          const messageErrorText = await messageResult.text();
          console.warn(
            `AUTO-CLOSE: Failed to add system message to conversation ${conversation.id}. Status: ${messageResult.status}, Error: ${messageErrorText}`
          );
        } else {
          console.log(
            `AUTO-CLOSE: Successfully added system message to conversation ${conversation.id}`
          );
        }

        // Trigger form field extraction
        console.log(
          `AUTO-CLOSE: Triggering form field extraction for conversation ${conversation.id}`
        );
        try {
          const extractResponse = await fetch(
            `${supabaseUrl}/functions/v1/extract-form-fields`,
            {
              method: "POST",
              headers: {
                apikey: supabaseKey,
                Authorization: `Bearer ${supabaseKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                conversationId: conversation.id,
                agentId: conversation.agent_id,
              }),
            }
          );

          if (!extractResponse.ok) {
            const extractErrorText = await extractResponse.text();
            console.warn(
              `AUTO-CLOSE: Form field extraction failed for conversation ${conversation.id}. Status: ${extractResponse.status}, Error: ${extractErrorText}`
            );
          } else {
            console.log(
              `AUTO-CLOSE: Form field extraction successfully triggered for conversation ${conversation.id}`
            );
          }
        } catch (extractError) {
          console.error(
            `AUTO-CLOSE: Error calling extract-form-fields function for conversation ${conversation.id}:`,
            extractError
          );
        }

        results.push({ id: conversation.id, success: true });
      }
    }

    console.log(
      `AUTO-CLOSE: Completed processing ${
        inactiveConversations.length
      } conversations, with ${
        results.filter((r) => r.success).length
      } successful closures`
    );

    return new Response(
      JSON.stringify({
        message: `Processed ${inactiveConversations.length} inactive conversations`,
        timestamp: now.toISOString(),
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error(
      "AUTO-CLOSE: Unexpected error in auto-close-conversations function:",
      error
    );
    return new Response(
      JSON.stringify({
        error: error.message || "An unexpected error occurred",
        timestamp: new Date().toISOString(),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } finally {
    console.log(
      "AUTO-CLOSE: Function execution completed at",
      new Date().toISOString()
    );
  }
});
