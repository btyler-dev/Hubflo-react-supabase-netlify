#!/bin/bash

# Simple Developer Start Script
# This script checks if everything is OK and starts development

echo "🚀 Starting Firmagent Development..."

# Quick health check
echo "🔍 Checking if everything is ready..."
npm run dev:check > /dev/null 2>&1

if [ $? -eq 0 ]; then
    echo "✅ Everything looks good! Starting development server..."
    npm run dev:old
else
    echo "⚠️  Something needs fixing. Let me auto-fix it for you..."
    echo ""
    echo "🔧 Running complete setup (this might take a moment)..."
    bash scripts/dev-fix.sh
    
    if [ $? -eq 0 ]; then
        echo ""
        echo "✅ Fixed! Now starting development server..."
        npm run dev:old
    else
        echo ""
        echo "❌ Auto-fix failed. Please run: npm run dev:fix"
        echo "   Or contact the team for help."
        exit 1
    fi
fi 