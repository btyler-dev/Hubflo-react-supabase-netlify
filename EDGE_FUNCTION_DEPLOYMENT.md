# Edge Function Deployment

This project uses Supabase Edge Functions to handle chat requests with the OpenAI Responses API. The deployment has been simplified so you don't need Docker!

## Recent Updates

⚠️ **IMPORTANT:** The old edge function `chat-with-agent` using chat completions API has been **completely removed**. Only use `chat-with-agent-v2` with the Responses API going forward.

✨ **New Feature: Web Search Integration**
- The agent now has web search capabilities via OpenAI web_search_preview tool
- Search results will be included in responses with proper citations
- No additional configuration needed - works automatically!

🔄 **API Update**: We've completely transitioned to the Responses API and deprecated the Chat Completions API.

## Automated Deployment (Recommended)

### Option 1: Use the Node.js Script (No Docker Required)

This is the easiest method that doesn't require Docker to be installed:

```bash
# Simply run the Node.js script
./deploy-edge-function.cjs
```

This script:
1. Reads the combined edge function code
2. Creates a zip package
3. Uses the Supabase Management API to deploy the function
4. Verifies the deployment
5. Updates your client code

### Option 2: Use the Shell Script (Requires Docker)

If you have Docker installed:

```bash
./deploy-edge-function.sh
```

## Manual Deployment Options

If you prefer to deploy manually:

### Option 1: Supabase Dashboard

1. Go to the [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project (AI AGENT)
3. Navigate to Edge Functions
4. Click "Create a new function"
5. Name it "chat-with-agent-v2"
6. Copy-paste the contents of `combined-edge-function-updated.ts` into the editor
7. Click "Deploy"

### Option 2: Using Supabase CLI (Requires Docker)

```bash
export SUPABASE_ACCESS_TOKEN=sbp_a8c5f0efb493f92de47f801e69678826f95146ba
npx supabase functions deploy chat-with-agent-v2 --project-ref gvaimfxjrywshlnkxrbi
```

## Testing

After deployment, you can test the edge function:

```bash
# Test with OPTIONS request (should return 200 OK)
curl -i -X OPTIONS "https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/chat-with-agent-v2"
```

## Environment Variables

The edge function requires these environment variables:

- `OPENAI_API_KEY`: Your OpenAI API key
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key

These will be automatically set when using the Supabase CLI or dashboard.

## Updating Client Code

After deploying the edge function, make sure your client code is set to use it:

```typescript
// src/hooks/chat/useMessageHandling.ts
const EDGE_FUNCTION_NAME = 'chat-with-agent-v2';
```

Our deployment scripts handle this automatically. 