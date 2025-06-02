# Local Development Setup Guide

This guide will help you set up your local development environment with Supabase and seed your local database with data from your remote instance.

## Prerequisites

- Node.js (v18 or higher)
- Docker Desktop (for local Supabase)
- Supabase CLI installed globally: `npm install -g supabase`

## Environment Configuration

### 1. Create Local Environment File

Create a `.env.local` file in your project root with the following content:

```bash
# Local Supabase Configuration
VITE_SUPABASE_URL="http://127.0.0.1:54321"
VITE_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"

# Service Role Key (for admin operations, keep secure)
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU"

# Email Configuration (you can use the same Resend key for local testing)
VITE_RESEND_API_KEY='re_LYwmLGDj_7kmsZSQRd892qoKYEJv8Sojf'

# Google OAuth Configuration (same as production or separate dev credentials)
GOOGLE_CLIENT_ID="473497301079-6sv16hpe3gmdii4rcbipd0id7igqm0mp.apps.googleusercontent.com"
GOOGLE_SECRET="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"

# Local Development URLs
VITE_APP_URL="http://localhost:5173"
VITE_API_URL="http://127.0.0.1:54321"

# Database Configuration
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
```

### 2. Environment File Priority

The application will load environment variables in this order:

1. `.env.local` (highest priority - for local development)
2. `.env` (production/default values)

## Database Setup

### 1. Start Local Supabase

```bash
# Start local Supabase instance
npm run db:start

# Check status
npm run db:status

# Access local Supabase Studio
npm run db:studio
# Opens http://127.0.0.1:54323
```

### 2. Apply Migrations

```bash
# Reset and apply all migrations
npm run db:reset

# Or just push new migrations
npm run db:push
```

### 3. Generate TypeScript Types

```bash
# Generate types from local database
npm run db:types
```

## Database Seeding Options

You have multiple options to seed your local database with data from your remote instance:

### Option 1: JavaScript-based Seeding (Recommended)

This method uses the Supabase JavaScript client to copy data table by table:

```bash
# Dry run to see what would be seeded
npm run db:seed:dry

# Seed all tables (clears existing data first)
npm run db:seed

# Seed without clearing existing data
npm run db:seed:no-clear

# Seed specific tables only
npm run db:seed:tables organizations,agents,conversations
```

**Features:**

- ✅ Handles foreign key dependencies
- ✅ Batch processing for large datasets
- ✅ Detailed progress reporting
- ✅ Error handling and recovery
- ✅ Dry run mode for testing

### Option 2: Supabase CLI Dump/Restore

This method uses PostgreSQL's native dump/restore functionality:

```bash
# Dump and restore data using Supabase CLI
npm run db:seed:supabase
```

**Features:**

- ✅ Fast for large datasets
- ✅ Uses native PostgreSQL tools
- ✅ Automatically excludes system tables
- ✅ Shows database statistics after completion

### Option 3: Manual Selective Seeding

For more control, you can modify the seeding script to target specific tables:

```bash
# Edit the tables list in scripts/seed-local-db.js
# Then run:
npm run db:seed
```

## Development Workflow

### 1. Daily Development Setup

```bash
# 1. Start local Supabase (if not running)
npm run db:start

# 2. Apply any new migrations
npm run db:push

# 3. Update TypeScript types
npm run db:types

# 4. Seed with fresh data (optional)
npm run db:seed:dry  # Check what would be seeded
npm run db:seed      # Actually seed the data

# 5. Start your development server
npm run dev
```

### 2. Quick Setup Script

For convenience, you can run the complete setup:

```bash
npm run db:setup  # Checks DB status and updates types
```

## Troubleshooting

### Local Supabase Won't Start

```bash
# Stop and restart
npm run db:stop
npm run db:start

# Check Docker containers
docker ps

# View logs
npm run db:logs
```

### Seeding Fails

```bash
# Check if local Supabase is running
curl http://127.0.0.1:54321/health

# Try the alternative seeding method
npm run db:seed:supabase

# Check specific table errors
npm run db:seed:dry
```

### Migration Issues

```bash
# Reset database completely
npm run db:reset

# Validate migrations
npm run db:validate

# Check migration status
npm run db:status
```

### Environment Variables Not Loading

1. Ensure `.env.local` exists in project root
2. Restart your development server
3. Check file permissions: `ls -la .env.local`

## Useful Commands Reference

| Command               | Description                    |
| --------------------- | ------------------------------ |
| `npm run db:start`    | Start local Supabase           |
| `npm run db:stop`     | Stop local Supabase            |
| `npm run db:restart`  | Restart local Supabase         |
| `npm run db:studio`   | Open Supabase Studio           |
| `npm run db:reset`    | Reset and apply all migrations |
| `npm run db:push`     | Apply new migrations           |
| `npm run db:types`    | Generate TypeScript types      |
| `npm run db:seed`     | Seed database with remote data |
| `npm run db:seed:dry` | Preview what would be seeded   |
| `npm run db:validate` | Validate migration files       |
| `npm run dev`         | Start development server       |

## URLs for Local Development

- **Application**: http://localhost:5173
- **Supabase API**: http://127.0.0.1:54321
- **Supabase Studio**: http://127.0.0.1:54323
- **PostgreSQL**: postgresql://postgres:postgres@127.0.0.1:54322/postgres

## Security Notes

- The local environment uses default Supabase demo keys
- Never commit `.env.local` to version control
- Use separate OAuth credentials for local development if needed
- Local database data is not persistent across `db:reset` operations

## Next Steps

1. Create your `.env.local` file with the configuration above
2. Run `npm run db:start` to start local Supabase
3. Run `npm run db:seed` to populate with data
4. Run `npm run dev` to start developing!

For any issues, check the troubleshooting section or refer to the [Supabase Local Development docs](https://supabase.com/docs/guides/cli/local-development).
