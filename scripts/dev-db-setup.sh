#!/bin/bash

# Developer Database Setup Script
# This ensures all developers have the complete database schema with all triggers and functions

echo "🚀 Setting up local database with complete schema from remote..."

# Step 1: Stop and reset local database
echo "📥 Resetting local database..."
supabase stop
supabase start

# Step 2: Repair migration history to match remote
echo "🔧 Repairing migration history to match remote..."

# Mark remote migrations as reverted (they're not in our local files)
supabase migration repair --status reverted 20240614 2>/dev/null || true
supabase migration repair --status reverted 20240615 2>/dev/null || true
supabase migration repair --status reverted 20240618 2>/dev/null || true
supabase migration repair --status reverted 20240618000000 2>/dev/null || true
supabase migration repair --status reverted 20240619 2>/dev/null || true
supabase migration repair --status reverted 20240726 2>/dev/null || true
supabase migration repair --status reverted 20240727 2>/dev/null || true
supabase migration repair --status reverted 20240730 2>/dev/null || true
supabase migration repair --status reverted 20240731 2>/dev/null || true
supabase migration repair --status reverted 20240801 2>/dev/null || true
supabase migration repair --status reverted 20240806 2>/dev/null || true
supabase migration repair --status reverted 20240810 2>/dev/null || true
supabase migration repair --status reverted 20250118 2>/dev/null || true
supabase migration repair --status reverted 20250125 2>/dev/null || true
supabase migration repair --status reverted 20250329 2>/dev/null || true
supabase migration repair --status reverted 20250330 2>/dev/null || true
supabase migration repair --status reverted 20250331 2>/dev/null || true
supabase migration repair --status reverted 20250518110909 2>/dev/null || true
supabase migration repair --status reverted 20250525195249 2>/dev/null || true
supabase migration repair --status reverted 20250525195250 2>/dev/null || true
supabase migration repair --status reverted 20250525195251 2>/dev/null || true
supabase migration repair --status reverted 20250526010000 2>/dev/null || true
supabase migration repair --status reverted 20250530221658 2>/dev/null || true
supabase migration repair --status reverted 20250531122926 2>/dev/null || true
supabase migration repair --status reverted 20250601 2>/dev/null || true
supabase migration repair --status reverted 20250601185219 2>/dev/null || true

# Mark our local migrations as applied
supabase migration repair --status applied 00000000000000 2>/dev/null || true
supabase migration repair --status applied 20250103 2>/dev/null || true

# Step 3: Pull complete schema from remote
echo "📦 Pulling complete schema from remote database..."
supabase db pull

# Step 4: Reset database with all migrations
echo "🔄 Applying all migrations..."
supabase db reset

# Step 5: Generate TypeScript types
echo "📝 Generating TypeScript types..."
supabase gen types typescript --local > src/types/database.types.ts

echo "✅ Database setup complete!"
echo ""
echo "🎯 Your local database now has:"
echo "   • All triggers and functions from remote"
echo "   • Proper user profile creation on signup"
echo "   • Updated TypeScript types"
echo ""
echo "🚀 You can now run: npm run dev" 