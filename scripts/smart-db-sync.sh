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