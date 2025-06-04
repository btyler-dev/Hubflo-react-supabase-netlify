#!/bin/bash

# Smart Database Sync - Only updates when there are real differences
# This script checks for schema differences before doing expensive operations

echo "🔍 Smart Database Sync - Checking for schema differences..."

# Function to get local schema hash
get_local_schema_hash() {
    docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
        SELECT md5(string_agg(
            n.nspname || '.' || c.relname || '.' || t.tgname || '.' || p.proname, 
            '|' ORDER BY n.nspname, c.relname, t.tgname, p.proname
        ))
        FROM pg_trigger t 
        JOIN pg_class c ON t.tgrelid = c.oid 
        JOIN pg_namespace n ON c.relnamespace = n.oid 
        LEFT JOIN pg_proc p ON t.tgfoid = p.oid
        WHERE n.nspname NOT IN ('information_schema', 'pg_catalog', 'pg_toast')
          AND NOT t.tgisinternal;
    " 2>/dev/null | tr -d ' '
}

# Function to check if Supabase is running
check_supabase_running() {
    if ! supabase status > /dev/null 2>&1; then
        echo "🚀 Starting Supabase (not running)..."
        supabase start
        sleep 5
    fi
}

# Function to get migration status
get_migration_status() {
    supabase migration list 2>/dev/null | grep -E "(Applied|Reverted)" | wc -l | tr -d ' '
}

# Function to check if data exists
check_data_exists() {
    echo "🔍 Checking data tables..."
    
    # Check key tables that should have data
    industries_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
        SELECT COUNT(*) FROM public.industries;
    " 2>/dev/null | tr -d ' ')
    
    organizations_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
        SELECT COUNT(*) FROM public.organizations;
    " 2>/dev/null | tr -d ' ')
    
    if [ "$industries_count" -eq 0 ]; then
        echo "❌ Industries table is empty (needed for onboarding)"
        return 1
    else
        echo "✅ Industries table has $industries_count records"
    fi
    
    echo "ℹ️  Organizations table has $organizations_count records"
    
    return 0
}

# Function to sync all data from remote
sync_all_data() {
    echo "📥 Syncing ALL data from remote database..."
    
    # Create temp directory for data files
    mkdir -p .temp-sync
    
    # Pull ALL data from remote
    echo "  📊 Pulling all data from remote..."
    npx supabase db dump --linked --data-only --schema public --file .temp-sync/all_data.sql 2>/dev/null
    
    if [ -f ".temp-sync/all_data.sql" ]; then
        echo "  🔄 Applying all data..."
        
        # Clear existing data from key tables first (to avoid conflicts)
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
        " 2>/dev/null
        
        # Apply all data
        echo "  📊 Applying all data from remote..."
        docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres < .temp-sync/all_data.sql 2>/dev/null
        
        # Verify key data was applied
        new_industries_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
            SELECT COUNT(*) FROM public.industries;
        " 2>/dev/null | tr -d ' ')
        
        new_organizations_count=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
            SELECT COUNT(*) FROM public.organizations;
        " 2>/dev/null | tr -d ' ')
        
        if [ "$new_industries_count" -gt 0 ]; then
            echo "  ✅ Successfully applied $new_industries_count industry records"
            echo "  ✅ Successfully applied $new_organizations_count organization records"
        else
            echo "  ❌ Failed to apply data properly"
            return 1
        fi
        
        echo "✅ All data sync completed successfully"
    else
        echo "❌ Could not pull data from remote"
        echo "💡 Make sure you're connected to the internet and linked to the remote project"
        return 1
    fi
    
    # Clean up
    rm -rf .temp-sync
    return 0
}

# Main logic
main() {
    # Check if Supabase is running
    check_supabase_running
    
    # Get current hashes and counts
    local_hash=$(get_local_schema_hash)
    migration_count=$(get_migration_status)
    
    # Store in temp file for comparison
    cache_file=".db-sync-cache"
    
    if [ -f "$cache_file" ]; then
        # Read previous state
        previous_hash=$(cat "$cache_file" | head -n1)
        previous_count=$(cat "$cache_file" | tail -n1)
        
        # Compare with current state
        if [ "$local_hash" = "$previous_hash" ] && [ "$migration_count" = "$previous_count" ]; then
            echo "✅ Database schema is up-to-date! No sync needed."
            echo "   Local schema hash: $local_hash"
            echo "   Migration count: $migration_count"
            
            # Still check data even if schema is up-to-date
            if ! check_data_exists; then
                echo "🔄 Schema is current but data is missing, syncing all data..."
                sync_all_data
            fi
            
            exit 0
        else
            echo "🔄 Schema differences detected:"
            echo "   Previous hash: $previous_hash"
            echo "   Current hash:  $local_hash"
            echo "   Migration count changed: $previous_count → $migration_count"
        fi
    else
        echo "📝 First run - will establish baseline after sync"
    fi
    
    # Only do expensive sync if differences detected
    echo "🔄 Syncing database schema (this may take a moment)..."
    
    # Try gentle sync first (just pull new migrations)
    echo "📥 Checking for new migrations..."
    if supabase db pull --dry-run 2>/dev/null | grep -q "Would create"; then
        echo "🆕 New migrations found, applying..."
        supabase db pull
    else
        echo "📋 No new migrations found"
    fi
    
    # Verify critical triggers exist
    echo "🔍 Verifying critical triggers..."
    missing_triggers=$(docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "
        SELECT COUNT(*) FROM (
            SELECT 'on_auth_user_created' as expected_trigger
            UNION ALL
            SELECT 'create_org_on_user_creation'
            UNION ALL  
            SELECT 'update_subscription_status_trigger'
        ) expected
        WHERE expected_trigger NOT IN (
            SELECT t.tgname
            FROM pg_trigger t 
            JOIN pg_class c ON t.tgrelid = c.oid 
            JOIN pg_namespace n ON c.relnamespace = n.oid 
            WHERE NOT t.tgisinternal
        );
    " 2>/dev/null | tr -d ' ')
    
    if [ "$missing_triggers" -gt 0 ]; then
        echo "❌ Missing $missing_triggers critical triggers! Running full sync..."
        bash scripts/dev-db-setup.sh
    else
        echo "✅ All critical triggers present"
    fi
    
    # Check and sync all data
    if ! check_data_exists; then
        echo "🔄 Data missing, syncing all data from remote..."
        sync_all_data
    fi
    
    # Update cache with new state
    new_hash=$(get_local_schema_hash)
    new_count=$(get_migration_status)
    echo "$new_hash" > "$cache_file"
    echo "$new_count" >> "$cache_file"
    
    echo "✅ Database sync complete!"
    echo "   New schema hash: $new_hash"
    echo "   Migration count: $new_count"
}

# Run main function
main 