# Environment Variables for chat-with-agent-v2

Copy these variables and set them in the Supabase Dashboard:

## Required Variables

```
OPENAI_API_KEY=your_openai_api_key_here
SUPABASE_URL=https://gvaimfxjrywshlnkxrbi.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

## Steps to Set Variables

1. Go to [Edge Functions](https://supabase.com/dashboard/project/gvaimfxjrywshlnkxrbi/functions) in the Supabase Dashboard
2. Click on the function `chat-with-agent-v2`
3. Navigate to the "Environment Variables" tab
4. Add each variable and its value
5. Click "Save"
6. Re-deploy the function using the new code from `combined-edge-function-updated.ts` which uses the correct OpenAI Responses API format with Input Item List and web search capability

Get your service role key from [API Settings](https://supabase.com/dashboard/project/gvaimfxjrywshlnkxrbi/settings/api).

## Important Note About OpenAI Responses API

The edge function has been updated to use the OpenAI Responses API with web search capability. It now:

1. Uses Input Item List format for consistent conversation handling
2. Properly includes a developer role message for system instructions
3. Maps all messages to the appropriate format
4. Provides web search capability with proper citations
5. Maintains compatibility with the existing client code

This update fully replaces the previous Chat Completions API implementation and adds web search functionality to enhance responses with real-time information.
