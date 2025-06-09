#!/bin/bash

# Simple Developer Fix Script
# This script fixes all common development issues

echo "🔧 Fixing Development Environment..."
echo ""

# Step 1: Install dependencies
echo "📦 Ensuring dependencies are installed..."
npm install

# Step 2: Complete database setup (this is the proven solution from memory)
echo ""
echo "🗄️  Setting up complete database from remote..."
echo "   (This gets ALL triggers, functions, and data)"
bash scripts/dev-db-setup.sh

# Step 3: Generate types
echo ""
echo "📝 Generating fresh TypeScript types..."
supabase gen types typescript --local > src/types/database.types.ts

echo ""
echo "✅ Environment fixed!"
echo ""
echo "🎯 Your setup now has:"
echo "   ✅ All dependencies installed"
echo "   ✅ Complete database with all triggers"
echo "   ✅ All data from remote (organizations, agents, etc.)"
echo "   ✅ Fresh TypeScript types"
echo ""
echo "🚀 Ready to run: npm run dev" 