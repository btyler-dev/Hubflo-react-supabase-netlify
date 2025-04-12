#!/bin/bash

# Script to deploy edge function using Supabase CLI via npx
# This script will work even if you don't have Docker installed locally

# Configuration
SUPABASE_ACCESS_TOKEN="sbp_a8c5f0efb493f92de47f801e69678826f95146ba"
PROJECT_REF="gvaimfxjrywshlnkxrbi"
FUNCTION_NAME="chat-with-agent-v2"

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Deploying $FUNCTION_NAME to Supabase project $PROJECT_REF${NC}"

# Create a temporary directory
TEMP_DIR=$(mktemp -d)
echo "Created temporary directory: $TEMP_DIR"

# Copy the combined file to a temporary location
cp combined-edge-function.ts "$TEMP_DIR/index.ts"
echo "Copied edge function to temporary directory"

# Create a simple deno.json file to ensure proper import resolution
echo '{
  "imports": {
    "https://deno.land/std@0.168.0/http/server.ts": "https://deno.land/std@0.168.0/http/server.ts"
  }
}' > "$TEMP_DIR/deno.json"

# Deploy using npx supabase function delete to purge any existing function
echo -e "${YELLOW}Removing existing function (if any)...${NC}"
SUPABASE_ACCESS_TOKEN=$SUPABASE_ACCESS_TOKEN npx supabase functions delete $FUNCTION_NAME --project-ref $PROJECT_REF --no-confirm || true

# Deploy the function
echo -e "${YELLOW}Deploying new function...${NC}"
cd "$TEMP_DIR" && SUPABASE_ACCESS_TOKEN=$SUPABASE_ACCESS_TOKEN npx supabase@latest functions deploy $FUNCTION_NAME --project-ref $PROJECT_REF --no-verify-jwt

# Check deployment status
if [ $? -eq 0 ]; then
  echo -e "${GREEN}Deployment successful!${NC}"
  
  # Create a request to test the function
  echo -e "${YELLOW}Testing function with a basic request...${NC}"
  curl -i -X OPTIONS "https://$PROJECT_REF.supabase.co/functions/v1/$FUNCTION_NAME" \
    -H "Content-Type: application/json"
  
  echo ""
  echo -e "${GREEN}Function URL: https://$PROJECT_REF.supabase.co/functions/v1/$FUNCTION_NAME${NC}"
  
  # Update the client code to use the new function
  echo -e "${YELLOW}Updating client code to use the new function...${NC}"
  sed -i '' 's/const EDGE_FUNCTION_NAME = .*/const EDGE_FUNCTION_NAME = '\''chat-with-agent-v2'\'';/' src/hooks/chat/useMessageHandling.ts
  
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}Client code updated successfully!${NC}"
  else
    echo -e "${RED}Failed to update client code. Please manually set EDGE_FUNCTION_NAME to 'chat-with-agent-v2' in src/hooks/chat/useMessageHandling.ts${NC}"
  fi
  
  # Clean up
  rm -rf "$TEMP_DIR"
  echo "Temporary files cleaned up"
  
  echo -e "${GREEN}Deployment complete! You can now test your application at http://localhost:8081${NC}"
else
  echo -e "${RED}Deployment failed.${NC}"
  # Clean up
  rm -rf "$TEMP_DIR"
  exit 1
fi 