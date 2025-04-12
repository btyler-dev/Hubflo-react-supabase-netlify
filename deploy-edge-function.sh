#!/bin/bash

# Script to deploy the chat-with-agent-v2 edge function to Supabase
# Make sure Docker Desktop is running before executing this script

# Set the access token and project reference
export SUPABASE_ACCESS_TOKEN=sbp_a8c5f0efb493f92de47f801e69678826f95146ba
PROJECT_REF=gvaimfxjrywshlnkxrbi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo "Docker is not running. Please start Docker Desktop and try again."
  exit 1
fi

# Deploy the function
echo "Deploying chat-with-agent-v2 function to project $PROJECT_REF..."
npx supabase functions deploy chat-with-agent-v2 --project-ref $PROJECT_REF

# Check the result
if [ $? -eq 0 ]; then
  echo "Deployment successful!"
else
  echo "Deployment failed. Please check the error message above."
fi 