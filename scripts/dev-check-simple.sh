#!/bin/bash

# Super Simple Developer Health Check
# Quick check if everything is working

echo "🔍 Quick Health Check..."

# Check if Supabase is running
if curl -s http://127.0.0.1:54321/rest/v1/ > /dev/null 2>&1; then
    echo "✅ Supabase is running"
    
    # Check if we have data
    ORG_COUNT=$(curl -s -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0" -H "Prefer: count=exact" "http://127.0.0.1:54321/rest/v1/organizations?select=count" 2>/dev/null | grep -o '"count":[0-9]*' | cut -d':' -f2)
    
    if [ "$ORG_COUNT" -gt 0 ] 2>/dev/null; then
        echo "✅ Database has data ($ORG_COUNT organizations)"
        echo ""
        echo "🎉 Everything looks good!"
        echo "🚀 Run: npm run dev"
    else
        echo "⚠️  Database is empty"
        echo "🔧 Run: npm run dev:fix"
    fi
else
    echo "❌ Supabase is not running"
    echo "🔧 Run: npm run dev:fix"
fi 