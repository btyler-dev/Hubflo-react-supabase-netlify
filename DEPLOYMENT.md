# Deploying the New OpenAI Responses API Edge Function

This project has been updated to use the OpenAI Responses API with a modular edge function architecture. To complete the deployment, follow these steps:

## Prerequisites

- Docker Desktop must be running
- Supabase CLI access
- Proper access token (already configured in the deployment script)

## Deployment Steps

1. Make sure Docker Desktop is running on your machine
2. Run the deployment script:
   ```bash
   ./deploy-edge-function.sh
   ```
3. Once deployed, update the edge function name constant in `src/hooks/chat/useMessageHandling.ts`:
   ```typescript
   // Change this
   const EDGE_FUNCTION_NAME = 'chat-with-agent';
   
   // To this
   const EDGE_FUNCTION_NAME = 'chat-with-agent-v2';
   ```
4. Test the application with the new edge function

## Testing After Deployment

1. Run the application locally:
   ```bash
   npm run dev
   ```
2. Test a chat session with an agent
3. Verify that all functionality still works:
   - Messages are sent and received
   - Previous conversation state is maintained
   - Form fields are properly collected
   - Knowledge items are used
   - All agent settings are applied

## Troubleshooting

If you encounter any issues:

1. Check the browser console and Supabase logs for errors
2. Verify that the edge function is properly deployed:
   ```bash
   export SUPABASE_ACCESS_TOKEN=sbp_a8c5f0efb493f92de47f801e69678826f95146ba
   npx supabase functions list --project-ref gvaimfxjrywshlnkxrbi
   ```
3. Temporarily revert to the old edge function if needed:
   ```typescript
   const EDGE_FUNCTION_NAME = 'chat-with-agent';
   ```

## Implementation Details

The new implementation:

1. Uses a modular approach with separate files for:
   - Main handler (index.ts)
   - Context building (context-builder.ts)
   - Database operations (database.ts)
   - Tools management (tools.ts)
   - Response parsing (response-parser.ts)

2. Takes advantage of the OpenAI Responses API, which allows:
   - Passing previous response IDs instead of full message history
   - Reduced token usage and improved performance
   - All the same capabilities as the previous implementation

The code is designed to be more maintainable and easier to extend in the future. 