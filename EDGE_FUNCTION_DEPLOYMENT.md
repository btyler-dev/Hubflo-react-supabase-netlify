# Edge Function Deployment Instructions

This project uses Supabase Edge Functions to handle chat requests with the OpenAI Responses API. Follow these instructions to deploy the edge function.

## Automated Deployment (Recommended)

The easiest way to deploy the edge function is using the provided script, which automates the entire process:

```bash
./deploy-edge-function.sh
```

This script will:
1. Create a temporary directory for deployment
2. Copy the combined edge function code
3. Deploy to Supabase using `npx` (no Docker needed)
4. Test the function to verify deployment
5. Update your client code to use the new function
6. Clean up temporary files

**Note**: The script does not require Docker to be installed, as it uses `npx` to run the Supabase CLI directly.

## Manual Deployment Options

If you prefer to deploy manually, you have several options:

### Option 1: Using Supabase CLI via npx (No Docker required)

```bash
# Step 1: Create a temporary directory
TEMP_DIR=$(mktemp -d)

# Step 2: Copy the combined file
cp combined-edge-function.ts "$TEMP_DIR/index.ts"

# Step 3: Create deno.json for imports
echo '{
  "imports": {
    "https://deno.land/std@0.168.0/http/server.ts": "https://deno.land/std@0.168.0/http/server.ts"
  }
}' > "$TEMP_DIR/deno.json"

# Step 4: Deploy the function
cd "$TEMP_DIR"
SUPABASE_ACCESS_TOKEN=sbp_a8c5f0efb493f92de47f801e69678826f95146ba npx supabase@latest functions deploy chat-with-agent-v2 --project-ref gvaimfxjrywshlnkxrbi --no-verify-jwt

# Step 5: Clean up
rm -rf "$TEMP_DIR"
```

### Option 2: Using Supabase Dashboard

1. Go to the [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project (AI AGENT)
3. Navigate to Edge Functions
4. Click "Create a new function"
5. Name it "chat-with-agent-v2"
6. Copy-paste the contents of `combined-edge-function.ts` into the editor
7. Click "Deploy"

## Testing

After deployment, you can test the edge function:

```bash
# Test with OPTIONS request (should return 200 OK)
curl -i -X OPTIONS "https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/chat-with-agent-v2"

# Test with a POST request (replace with your test data)
curl -X POST "https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/chat-with-agent-v2" \
  -H "Content-Type: application/json" \
  -d '{"agent":{"id":"test-agent"}, "messages":[{"type":"user","content":"Hello"}]}'
```

## Environment Variables

The edge function requires these environment variables:

- `OPENAI_API_KEY`: Your OpenAI API key
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key

These are automatically set up when deploying with the CLI, but may need to be configured manually in the Supabase Dashboard.

## Updating Client Code

After deploying the edge function, update your client code to use it:

```typescript
// src/hooks/chat/useMessageHandling.ts
const EDGE_FUNCTION_NAME = 'chat-with-agent-v2';
```

The automated script handles this for you, but you may need to update it manually if you deploy through the dashboard. 