# Local Database Quick Start Guide

## 🚀 One-Command Setup

```bash
npm run dev
```

This single command will:

- ✅ Check your environment configuration
- ✅ Start Supabase locally if needed
- ✅ Test database connections
- ✅ Set up the database if issues are found
- ✅ Start the development server

## 🔧 Manual Setup Commands

### Environment Setup

```bash
npm run env:setup    # Interactive environment setup
npm run env:check    # Check current environment
```

### Database Management

```bash
npm run db:check     # Quick health check
npm run db:setup     # Complete local setup
npm run db:connect   # Test connections only
npm run db:reset     # Reset local database
npm run db:start     # Start Supabase
npm run db:stop      # Stop Supabase
npm run db:types     # Generate TypeScript types
```

### Remote Schema Sync

```bash
npm run db:sync         # Interactive sync with remote
npm run db:sync:quick   # Automated sync (no prompts)
npm run db:sync:pull    # Pull complete schema
npm run db:sync:check   # Test remote connection
```

### Database Seeding

```bash
npm run db:seed          # Seed with remote data
npm run db:seed:dry      # Dry run (see what would be seeded)
npm run db:seed:tables   # List available tables
npm run db:seed:no-clear # Seed without clearing existing data
```

### Development Setup

```bash
npm run dev:check           # Check development environment
npm run dev:setup:complete  # Complete fresh setup
npm run dev:setup:quick     # Quick setup (skip seeding)
```

## 📋 Environment Variables

Your `.env.local` should contain:

```env
# Local Supabase Configuration
VITE_SUPABASE_URL="http://127.0.0.1:54321"
VITE_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Database Configuration
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
SUPABASE_DB_PASSWORD="Y6cYLv67uvt!yFw"

# Local Development URLs
VITE_API_URL="http://127.0.0.1:54321"
VITE_APP_URL="http://localhost:5173"
```

## 🌐 Local URLs

After running `npm run dev`:

- **App:** http://localhost:5173
- **Database Studio:** http://127.0.0.1:54323
- **API:** http://127.0.0.1:54321
- **Database:** postgresql://postgres:postgres@127.0.0.1:54322/postgres

## 🔄 Daily Workflow

### Standard Development

```bash
npm run dev              # Start development
```

### When Remote Schema Changes

```bash
npm run db:sync          # Sync with remote
npm run dev              # Restart development
```

### Troubleshooting

```bash
npm run db:check         # Diagnose issues
npm run db:setup         # Full reset if needed
supabase stop && supabase start  # Nuclear option
```

## ⚡ Key Features

### ✅ Automated Local Connection

- Auto-starts Supabase if not running
- Tests both database and API connections
- Validates environment configuration
- Clear error messages with solutions

### ✅ Remote Schema Sync

- Multiple sync strategies (pull, diff, repair)
- Automated password handling via environment variables
- Backup creation before destructive operations
- Fallback methods if primary sync fails

### ✅ Developer Experience

- Single command startup
- Visual feedback with URLs and commands
- Comprehensive troubleshooting guidance
- Graceful error handling and recovery

## 🆘 Common Issues

### "Connection Refused"

1. Check Docker: `docker ps`
2. Restart Supabase: `supabase stop && supabase start`
3. Check ports: `lsof -i :54321,54322,54323`

### "Password Authentication Failed"

1. Check internet connection
2. Verify VPN isn't interfering
3. Test: `supabase projects list`

### "Environment Issues"

1. Run: `npm run env:setup`
2. Verify `.env.local` has local URLs (127.0.0.1)
3. Check all required variables are present

## 🔐 Password Management

The system uses `SUPABASE_DB_PASSWORD` environment variable:

- ✅ Stored in `.env.local` and `.env`
- ✅ Automatically provided to CLI commands
- ✅ Respects interactive password entry rule
- ✅ No PGPASSWORD environment variable needed

## 📚 Additional Resources

- **Memory Documentation:** `.cursor/memory/local_database_connection_management.md`
- **Migration Management:** Uses existing Husky validation system
- **Supabase Branching:** Automatic Preview Branches for PRs
- **Production Safety:** Multiple validation layers

---

**Need help?** Run `npm run db:check` for diagnostics or `npm run env:setup` for environment issues.
