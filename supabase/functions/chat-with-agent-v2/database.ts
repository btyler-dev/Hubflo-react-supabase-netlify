/**
 * @deprecated This module is part of the deprecated chat-with-agent-v2 function.
 * Please use chat-with-agent instead.
 */

// Database interactions
export async function updateConversationState(conversationId, state) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase credentials");
    return;
  }
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`, {
      method: 'PATCH',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        state: state,
        updated_at: new Date().toISOString()
      })
    });
    if (!response.ok) {
      console.error(`Failed to update conversation state: ${await response.text()}`);
    } else {
      console.log(`Successfully updated conversation ${conversationId} to state '${state}'`);
    }
  } catch (err) {
    console.error("Error updating conversation state:", err);
  }
}
// Fetch form fields for an agent
export async function fetchFormFields(agentId) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase credentials");
    return [];
  }
  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${agentId}&field_type=eq.in_conversation&order=position.asc`, 
      {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey
        }
      }
    );
    
    if (!response.ok) {
      console.error(`Failed to fetch form fields: ${await response.text()}`);
      return [];
    }
    
    const fields = await response.json();
    console.log(`Fetched ${fields.length} in-conversation form fields for agent ${agentId}`);
    return fields;
  } catch (err) {
    console.error("Error fetching form fields:", err);
    return [];
  }
}
