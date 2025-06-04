#!/bin/bash

# Sync All Data Script
# This script syncs ALL data from the remote database that the app needs to function
# without doing a full database reset

echo "📊 Syncing ALL Data from Remote Database"
echo "=" * 50

# Function to check if Supabase is running
check_supabase_running() {
    if ! supabase status > /dev/null 2>&1; then
        echo "🚀 Starting Supabase (not running)..."
        supabase start
        sleep 5
    fi
}

# Function to check current data state
check_current_data() {
    echo "🔍 Checking current data state..."
    
    # Check key tables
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
    
    echo "   Industries: $industries_count records"
    echo "   Organizations: $organizations_count records"
    echo "   Users: $users_count records"
    echo "   Agents: $agents_count records"
    
    if [ "$industries_count" -eq 0 ]; then
        echo "❌ Industries table is empty - this will cause onboarding issues"
        return 1
    else
        echo "✅ Data tables have content"
        return 0
    fi
}

# Function to sync all data from remote
sync_all_data() {
    echo "📥 Pulling ALL data from remote database..."
    
    # Create temp directory for data files
    mkdir -p .temp-all-sync
    
    # Pull ALL data from remote
    npx supabase db dump --linked --data-only --schema public --file .temp-all-sync/all_data.sql 2>/dev/null
    
    if [ -f ".temp-all-sync/all_data.sql" ]; then
        echo "🔄 Applying all data..."
        
        # Clear existing data from all tables first (to avoid conflicts)
        echo "  🗑️  Clearing existing data..."
        docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -c "
            TRUNCATE TABLE public.industries CASCADE;
            TRUNCATE TABLE public.organizations CASCADE;
            TRUNCATE TABLE public.users CASCADE;
            TRUNCATE TABLE public.agents CASCADE;
            TRUNCATE TABLE public.conversations CASCADE;
            TRUNCATE TABLE public.messages CASCADE;
            TRUNCATE TABLE public.knowledge_items CASCADE;
            TRUNCATE TABLE public.agent_templates CASCADE;
            TRUNCATE TABLE public.agent_skills CASCADE;
            TRUNCATE TABLE public.agent_rules CASCADE;
        " 2>/dev/null
        
        # Apply all data
        echo "  📊 Applying all data from remote..."
        docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres < .temp-all-sync/all_data.sql 2>/dev/null
        
        # Verify data was applied
        new_industries_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
            SELECT COUNT(*) FROM public.industries;
        " 2>/dev/null | tr -d ' ')
        
        new_organizations_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
            SELECT COUNT(*) FROM public.organizations;
        " 2>/dev/null | tr -d ' ')
        
        new_users_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
            SELECT COUNT(*) FROM public.users;
        " 2>/dev/null | tr -d ' ')
        
        new_agents_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
            SELECT COUNT(*) FROM public.agents;
        " 2>/dev/null | tr -d ' ')
        
        if [ "$new_industries_count" -gt 0 ]; then
            echo "  ✅ Successfully applied $new_industries_count industry records"
            echo "  ✅ Successfully applied $new_organizations_count organization records"
            echo "  ✅ Successfully applied $new_users_count user records"
            echo "  ✅ Successfully applied $new_agents_count agent records"
        else
            echo "  ❌ Failed to apply data"
            return 1
        fi
        
        echo "✅ All data sync completed successfully"
    else
        echo "❌ Could not pull data from remote"
        echo "💡 Make sure you're connected to the internet and linked to the remote project"
        return 1
    fi
    
    # Clean up
    rm -rf .temp-all-sync
    return 0
}

# Main execution
main() {
    # Check if Supabase is running
    check_supabase_running
    
    # Check current data state
    if check_current_data; then
        echo ""
        echo "✅ Data is already present!"
        echo "💡 If you want to refresh all data anyway, continue..."
        echo ""
        read -p "Do you want to refresh ALL data from remote? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            echo "🚫 Sync cancelled"
            exit 0
        fi
    fi
    
    # Sync all data
    if sync_all_data; then
        echo ""
        echo "=" * 50
        echo "🎉 All data sync completed successfully!"
        echo ""
        echo "📊 What was synced:"
        echo "   ✅ Industries data (needed for onboarding)"
        echo "   ✅ Organizations data (existing companies)"
        echo "   ✅ Users data (existing user accounts)"
        echo "   ✅ Agents data (existing AI agents)"
        echo "   ✅ Conversations and messages"
        echo "   ✅ Knowledge items and templates"
        echo ""
        echo "🚀 Your app should now work exactly like production:"
        echo "   • User onboarding flow"
        echo "   • Industry selection"
        echo "   • Agent creation and management"
        echo "   • All existing data and content"
        echo ""
        echo "=" * 50
    else
        echo ""
        echo "❌ Data sync failed!"
        echo ""
        echo "🔧 Troubleshooting:"
        echo "1. Check internet connection"
        echo "2. Verify Supabase project is linked: npx supabase status"
        echo "3. Try full sync: npm run db:sync:full"
        echo "4. Check if you have access to the remote project"
        exit 1
    fi
}

# Run main function
main "$@" 