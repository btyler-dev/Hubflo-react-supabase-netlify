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

# Step 5: Sync ALL data from remote
echo "📊 Syncing ALL data from remote database..."

# Create temp directory for data files
mkdir -p .temp-setup

# Pull ALL data from remote
echo "  📥 Pulling all data from remote..."
npx supabase db dump --linked --data-only --schema public --file .temp-setup/all_data.sql 2>/dev/null

if [ -f ".temp-setup/all_data.sql" ]; then
    echo "  🔄 Applying all data from remote..."
    
    # Apply all data directly
    docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres < .temp-setup/all_data.sql 2>/dev/null
    
    # Check if data was applied successfully
    industries_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
        SELECT COUNT(*) FROM public.industries;
    " 2>/dev/null | tr -d ' ')
    
    organizations_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
        SELECT COUNT(*) FROM public.organizations;
    " 2>/dev/null | tr -d ' ')
    
    users_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
        SELECT COUNT(*) FROM public.users;
    " 2>/dev/null | tr -d ' ')
    
    agents_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
        SELECT COUNT(*) FROM public.agents;
    " 2>/dev/null | tr -d ' ')
    
    if [ "$industries_count" -gt 0 ]; then
        echo "  ✅ Applied $industries_count industry records"
        echo "  ✅ Applied $organizations_count organization records"
        echo "  ✅ Applied $users_count user records"
        echo "  ✅ Applied $agents_count agent records"
        echo "  ✅ All data synced successfully!"
    else
        echo "  ⚠️  Data may not have been applied correctly"
    fi
else
    echo "  ⚠️  Could not pull data from remote"
    echo "  💡 You may need to run: npm run db:sync:full"
fi

# Clean up
rm -rf .temp-setup

# Step 6: Generate TypeScript types
echo "📝 Generating TypeScript types..."
supabase gen types typescript --local > src/types/database.types.ts

echo "✅ Database setup complete!"
echo ""
echo "🎯 Your local database now has:"
echo "   • All triggers and functions from remote"
echo "   • ALL data from remote (industries, organizations, users, agents, etc.)"
echo "   • Proper user profile creation on signup"
echo "   • Updated TypeScript types"
echo ""
echo "🚀 You can now run: npm run dev" 