#!/bin/bash

set -e

echo "🔧 Fixing Supabase migration issues..."
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Change to migrations directory
cd supabase/migrations

echo "📋 Current migration files:"
ls -la *.sql | head -10
echo ""

# Step 1: Remove duplicate migrations
echo "🗑️  Removing duplicate migration files..."

if [ -f "20240618_create_vector_store_mappings.sql" ]; then
    echo "   Removing incomplete duplicate: 20240618_create_vector_store_mappings.sql"
    rm "20240618_create_vector_store_mappings.sql"
fi

if [ -f "20240810_alter_allow_web_search_type.sql" ]; then
    echo "   Removing later duplicate: 20240810_alter_allow_web_search_type.sql"
    rm "20240810_alter_allow_web_search_type.sql"
fi

echo -e "${GREEN}✅ Duplicates removed${NC}"
echo ""

# Step 2: Standardize naming conventions
echo "📝 Standardizing migration file names..."

# Function to rename files to standard format
rename_migration() {
    local old_name="$1"
    local new_name="$2"
    
    if [ -f "$old_name" ]; then
        echo "   Renaming: $old_name -> $new_name"
        mv "$old_name" "$new_name"
    fi
}

# Rename files with inconsistent naming
rename_migration "20240531_rules_migration_to_agents.sql.applied" "20240531000000_rules_migration_to_agents.sql"
rename_migration "20250118_convert_to_industries.sql" "20250118000000_convert_to_industries.sql"
rename_migration "20240614_add_allow_web_search_to_agents.sql" "20240614000000_add_allow_web_search_to_agents.sql"
rename_migration "20240615_add_notification_webhook_url_to_agents.sql" "20240615000000_add_notification_webhook_url_to_agents.sql"
rename_migration "20240619_create_subscription_tables.sql" "20240619000000_create_subscription_tables.sql"
rename_migration "20240726_add_pre_session_field_type.sql" "20240726000000_add_pre_session_field_type.sql"
rename_migration "20240727_add_name_email_toggle_support.sql" "20240727000000_add_name_email_toggle_support.sql"
rename_migration "20240730_add_splash_page_customization.sql" "20240730000000_add_splash_page_customization.sql"
rename_migration "20240731_add_chat_background_to_organizations.sql" "20240731000000_add_chat_background_to_organizations.sql"
rename_migration "20240801_add_display_hubflo_branding_to_organizations.sql" "20240801000000_add_display_hubflo_branding_to_organizations.sql"
rename_migration "20240806_alter_allow_web_search_type.sql" "20240806000000_alter_allow_web_search_type.sql"
rename_migration "20240806_remove_goal_from_agents.sql" "20240806000001_remove_goal_from_agents.sql"
rename_migration "20250329_create_organization_rpc.sql" "20250329000000_create_organization_rpc.sql"
rename_migration "20250330_add_greeting_to_agents.sql" "20250330000000_add_greeting_to_agents.sql"
rename_migration "20250331_add_goal_to_agents.sql" "20250331000000_add_goal_to_agents.sql"
rename_migration "20250601_form_fields_optional_key.sql" "20250601000000_form_fields_optional_key.sql"

echo -e "${GREEN}✅ File names standardized${NC}"
echo ""

# Step 3: Create backup of current state
echo "💾 Creating backup of current migration state..."
backup_dir="../migration-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup_dir"
cp *.sql "$backup_dir/"
echo "   Backup created at: $backup_dir"
echo -e "${GREEN}✅ Backup created${NC}"
echo ""

# Step 4: Validate the fixes
echo "🔍 Validating fixed migrations..."
cd ../..
node scripts/validate-migrations.js

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ All migration issues fixed successfully!${NC}"
    echo ""
    echo "📋 Next steps:"
    echo "1. Review the changes: git diff supabase/migrations/"
    echo "2. Test locally: npm run db:reset && npm run db:migrate"
    echo "3. Commit the fixes: git add . && git commit -m 'fix: resolve migration naming and duplicate issues'"
    echo "4. Create master schema file: npm run db:create-schema"
else
    echo -e "${RED}❌ Validation failed. Please check the output above.${NC}"
    exit 1
fi 