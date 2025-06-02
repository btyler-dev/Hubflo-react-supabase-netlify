#!/bin/bash

# Seed Local Database with Remote Data using Supabase CLI
# This script uses pg_dump and pg_restore to copy data from remote to local

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
REMOTE_PROJECT_ID="gvaimfxjrywshlnkxrbi"
LOCAL_DB_URL="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
DUMP_FILE="tmp/remote_data_dump.sql"

# Create tmp directory if it doesn't exist
mkdir -p tmp

echo -e "${BLUE}🌱 Starting database seeding process...${NC}"

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo -e "${RED}❌ Supabase CLI is not installed. Please install it first:${NC}"
    echo "npm install -g supabase"
    exit 1
fi

# Check if local Supabase is running
if ! curl -s http://127.0.0.1:54321/health > /dev/null; then
    echo -e "${YELLOW}⚠️  Local Supabase is not running. Starting it now...${NC}"
    supabase start
    
    # Wait for it to be ready
    echo -e "${BLUE}⏳ Waiting for local Supabase to be ready...${NC}"
    sleep 10
fi

echo -e "${BLUE}📥 Dumping data from remote database...${NC}"

# Option 1: Dump only data (no schema) from specific tables
supabase db dump \
    --project-id "$REMOTE_PROJECT_ID" \
    --data-only \
    --file "$DUMP_FILE" \
    --exclude-table-data 'auth.*' \
    --exclude-table-data 'storage.*' \
    --exclude-table-data 'realtime.*' \
    --exclude-table-data '_realtime.*'

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Successfully dumped remote data${NC}"
else
    echo -e "${RED}❌ Failed to dump remote data${NC}"
    exit 1
fi

echo -e "${BLUE}📤 Restoring data to local database...${NC}"

# Restore the data to local database
psql "$LOCAL_DB_URL" -f "$DUMP_FILE"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Successfully restored data to local database${NC}"
else
    echo -e "${RED}❌ Failed to restore data to local database${NC}"
    exit 1
fi

# Clean up
echo -e "${BLUE}🧹 Cleaning up temporary files...${NC}"
rm -f "$DUMP_FILE"

echo -e "${GREEN}🎉 Database seeding completed successfully!${NC}"
echo -e "${BLUE}💡 Next steps:${NC}"
echo "1. Check your local app to verify the data"
echo "2. Run 'npm run dev' to start your application"
echo "3. Access Supabase Studio at http://127.0.0.1:54323"

# Optional: Show some stats
echo -e "\n${BLUE}📊 Database Statistics:${NC}"
psql "$LOCAL_DB_URL" -c "
SELECT 
    schemaname,
    tablename,
    n_tup_ins as inserts,
    n_tup_upd as updates,
    n_tup_del as deletes
FROM pg_stat_user_tables 
WHERE schemaname = 'public'
ORDER BY tablename;
" 