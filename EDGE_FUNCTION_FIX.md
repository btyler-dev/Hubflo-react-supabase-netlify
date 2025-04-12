# Fixing the Edge Function 500 Error

The edge function is deployed but returning a 500 error. This is likely because the required environment variables are not set. Here's how to fix it:

## Required Environment Variables

The edge function needs these environment variables:

1. `OPENAI_API_KEY` - Your OpenAI API key
2. `SUPABASE_URL` - The URL of your Supabase project (https://gvaimfxjrywshlnkxrbi.supabase.co)
3. `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key

## How to Set Environment Variables

### Option 1: Using the Supabase Dashboard (Recommended)

1. Go to the Supabase Dashboard at https://supabase.com/dashboard/project/gvaimfxjrywshlnkxrbi/functions
2. Click on the function `chat-with-agent-v2`
3. Click on "Environment Variables" tab
4. Add the following variables:
   - Name: `OPENAI_API_KEY`, Value: your-openai-api-key
   - Name: `SUPABASE_URL`, Value: `https://gvaimfxjrywshlnkxrbi.supabase.co`
   - Name: `SUPABASE_SERVICE_ROLE_KEY`, Value: your-service-role-key
5. Click "Save"

You can find your Supabase service role key in Project Settings > API > Service Role Key.

### Option 2: Using the CLI (Requires Docker)

If you have Docker installed, you can set the environment variables using the Supabase CLI:

```bash
supabase secrets set OPENAI_API_KEY=your-openai-api-key --project-ref gvaimfxjrywshlnkxrbi
supabase secrets set SUPABASE_URL=https://gvaimfxjrywshlnkxrbi.supabase.co --project-ref gvaimfxjrywshlnkxrbi
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key --project-ref gvaimfxjrywshlnkxrbi
```

## After Setting Environment Variables

After setting the environment variables:

1. Re-deploy the function (if using Dashboard, click "Deploy" again)
2. Update the client code in `src/hooks/chat/useMessageHandling.ts`:
   ```typescript
   const EDGE_FUNCTION_NAME = 'chat-with-agent-v2';
   ```
3. Test your application at http://localhost:8081

## Verifying the Fix

To verify that the function is working correctly:

```bash
curl -i -X POST "https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/chat-with-agent-v2" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMxOTYzODksImV4cCI6MjA1ODc3MjM4OX0.FU12ibgIIk0uG3u3oXDFl43Rn4nuzV1xWEozT7CQcNg" \
  -d '{"agent":{"id":"test-agent"}, "messages":[{"type":"user","content":"Hello"}]}'
```

You should get a valid response if the environment variables are set correctly. 