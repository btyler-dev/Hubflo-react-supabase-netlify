# Deploying Edge Functions with Supabase MCP

This document outlines how to deploy the `chat-with-agent-v2` edge function when the MCP edge function deployment feature becomes available.

## Current Status

As of April 2025, the Supabase MCP's ability to "Create and deploy Edge Functions" is mentioned in the "What's next?" section of [Supabase MCP Server blog post](https://supabase.com/blog/mcp-server), indicating it's not yet fully implemented.

## Temporary Solution

Until the MCP edge function deployment is available, we have:

1. Created the modular edge function structure at `supabase/functions/chat-with-agent-v2/`
2. Temporarily set the app to use the original `chat-with-agent` function
3. Created a ZIP file of the new edge function for easy deployment

## When MCP Edge Function Deployment Is Available

1. Use the Supabase MCP to deploy the edge function:
   ```javascript
   // This is pseudo-code based on expected MCP API, actual implementation might differ
   mcp_supabase_deploy_edge_function({
     project_id: "gvaimfxjrywshlnkxrbi",
     function_name: "chat-with-agent-v2",
     function_path: "supabase/functions/chat-with-agent-v2"
   });
   ```

2. Update the edge function name in `src/hooks/chat/useMessageHandling.ts`:
   ```typescript
   const EDGE_FUNCTION_NAME = 'chat-with-agent-v2';
   ```

3. Test the implementation with your agents to ensure:
   - Messages are sent and received correctly
   - Previous conversation state is maintained
   - Form fields are collected as expected
   - Knowledge items are used in responses
   - All agent settings are applied correctly

## Alternative Deployment Methods

If MCP edge function deployment isn't available soon, consider:

1. Setting up Docker Desktop and using the Supabase CLI:
   ```bash
   export SUPABASE_ACCESS_TOKEN=sbp_a8c5f0efb493f92de47f801e69678826f95146ba
   npx supabase functions deploy chat-with-agent-v2 --project-ref gvaimfxjrywshlnkxrbi
   ```

2. Use the Supabase Dashboard to deploy the function manually (upload the ZIP file)

3. Ask the Supabase team about the timeline for the MCP edge function deployment feature 