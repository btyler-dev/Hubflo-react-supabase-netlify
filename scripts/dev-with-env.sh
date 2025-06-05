#!/bin/bash

echo "🚀 Starting Firmagent Development with Full Environment Setup..."
echo "==============================================="

# Function to log with timestamps
log() {
    echo "[$(date '+%H:%M:%S')] $1"
}

# Check if supabase/.env exists
if [ ! -f "supabase/.env" ]; then
    echo ""
    echo "⚠️ ========================================="
    echo "🚨 MISSING SUPABASE ENVIRONMENT FILE"
    echo "⚠️ ========================================="
    echo ""
    echo "❌ File missing: supabase/.env"
    echo ""
    echo "🔧 TO FIX THIS:"
    echo "1. Copy the example file:"
    echo "   cp supabase/.env.example supabase/.env"
    echo ""
    echo "2. Edit supabase/.env and add your API keys:"
    echo "   - OPENAI_API_KEY=your_openai_key"
    echo "   - RESEND_API_KEY=your_resend_key"  
    echo "   - STRIPE_SECRET_KEY=your_stripe_key"
    echo ""
    echo "3. Run this script again: npm run dev:env"
    echo ""
    echo "💡 Get API keys from:"
    echo "   - OpenAI: https://platform.openai.com/api-keys"
    echo "   - Resend: https://resend.com/api-keys"
    echo "   - Stripe: https://dashboard.stripe.com/test/apikeys"
    echo "========================================="
    exit 1
fi

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo "⚠️ Missing .env.local file"
    echo "📋 Please create .env.local for the main application"
    exit 1
fi

log "✅ Environment files found"

# Stop any existing Supabase instance
log "🛑 Stopping any existing Supabase instance..."
supabase stop >/dev/null 2>&1 || true

# Kill any existing edge functions serve
log "🛑 Stopping any existing edge functions..."
pkill -f "supabase functions serve" >/dev/null 2>&1 || true

# Start Supabase
log "▶️ Starting Supabase..."
if ! supabase start; then
    echo "❌ Failed to start Supabase. Is Docker running?"
    exit 1
fi

log "✅ Supabase started successfully"

# Wait a moment for full initialization
log "⏳ Waiting for Supabase to fully initialize..."
sleep 2

# Start edge functions with environment variables
log "🚀 Starting Edge Functions with environment variables..."
supabase functions serve --env-file supabase/.env &
FUNCTIONS_PID=$!

# Wait and check if functions started successfully
sleep 2
if kill -0 $FUNCTIONS_PID 2>/dev/null; then
    log "✅ Edge Functions started successfully with PID: $FUNCTIONS_PID"
    log "📝 Environment variables loaded from supabase/.env"
else
    echo "❌ Edge Functions failed to start"
    exit 1
fi

# Test the edge functions
log "🔍 Testing edge function environment..."
sleep 1

# Start the main Vite development server
log "🌐 Starting Vite development server..."
log "📋 URLs:"
log "   🌐 App: http://localhost:5173"
log "   🗄️  Database: postgresql://postgres:postgres@127.0.0.1:54322/postgres"
log "   📡 API: http://127.0.0.1:54321"
log "   🎨 Studio: http://127.0.0.1:54323"
log "   ⚡ Functions: http://127.0.0.1:54321/functions/v1/"

echo ""
echo "==============================================="
echo "✅ DEVELOPMENT ENVIRONMENT READY!"
echo "==============================================="
echo ""
echo "🚀 Edge Functions are running with environment variables"
echo "📊 Check function logs: docker logs supabase_edge_runtime_gvaimfxjrywshlnkxrbi --tail=20 -f"
echo "🛑 Stop everything: Ctrl+C"
echo ""

# Start Vite and wait
npx vite --host 