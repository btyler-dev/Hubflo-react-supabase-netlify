#!/bin/bash

echo "🔄 Restarting Supabase with proper environment configuration..."

# Stop Supabase
echo "⏹️ Stopping Supabase..."
supabase stop

# Start Supabase
echo "▶️ Starting Supabase..."
supabase start

# Wait a moment for Supabase to fully start
echo "⏳ Waiting for Supabase to fully initialize..."
sleep 3

# Check if supabase/.env exists
if [ -f "supabase/.env" ]; then
    echo "📁 Found supabase/.env file"
    
    # Kill any existing functions serve processes
    echo "🛑 Stopping existing edge functions..."
    pkill -f "supabase functions serve" 2>/dev/null || true
    
    # Start functions serve with environment file
    echo "🚀 Starting Edge Functions with environment variables..."
    supabase functions serve --env-file supabase/.env &
    
    # Store the process ID
    FUNCTIONS_PID=$!
    echo "✅ Edge Functions started with PID: $FUNCTIONS_PID"
    echo "📝 Environment variables loaded from supabase/.env"
    
    # Wait a moment and check if the process is still running
    sleep 2
    if kill -0 $FUNCTIONS_PID 2>/dev/null; then
        echo "✅ Edge Functions are running successfully"
    else
        echo "❌ Edge Functions failed to start"
        exit 1
    fi
else
    echo "⚠️ No supabase/.env file found"
    echo "📋 Please create supabase/.env with your API keys:"
    echo "   cp supabase/.env.example supabase/.env"
    echo "   # Then edit supabase/.env with your actual API keys"
fi

echo ""
echo "✅ Supabase restart complete!"
echo "🌐 Check the status with: supabase status"
echo "📊 View logs with: docker logs supabase_edge_runtime_gvaimfxjrywshlnkxrbi" 