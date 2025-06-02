# Team Onboarding Guide

This guide ensures that all team members have a consistent local development environment with properly seeded data. Follow these steps to get up and running quickly.

## 🚀 Quick Start (Recommended)

For new team members, run this single command to set up everything automatically:

```bash
npm run dev:setup:complete
```

This will:

- ✅ Check prerequisites (Node.js, Docker, Supabase CLI)
- ✅ Create your `.env.local` file
- ✅ Install dependencies
- ✅ Start local Supabase
- ✅ Apply database migrations
- ✅ Generate TypeScript types
- ✅ Seed database with production data
- ✅ Verify your complete setup

**Estimated time: 5-10 minutes** (depending on Docker image downloads)

## 📋 Prerequisites

Before running the setup, ensure you have:

1. **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
2. **Docker Desktop** - [Download here](https://www.docker.com/products/docker-desktop)
3. **Supabase CLI** - Install with: `npm install -g supabase`

## 🔧 Manual Setup (Alternative)

If you prefer to set up manually or the automatic setup fails:

### 1. Clone and Install

```bash
git clone <repository-url>
cd firmagent
npm install
```

### 2. Environment Configuration

```bash
# Copy the template and edit as needed
cp docs/LOCAL_DEVELOPMENT_SETUP.md .env.local
# Edit .env.local with the local Supabase configuration
```

### 3. Start Services

```bash
npm run db:start    # Start local Supabase
npm run db:reset    # Apply migrations
npm run db:types    # Generate TypeScript types
```

### 4. Seed Database

```bash
npm run db:seed     # Seed with production data
```

### 5. Verify Setup

```bash
npm run dev:check   # Verify everything is working
```

## 🔍 Daily Development Workflow

### Starting Your Day

```bash
# Check if your environment is ready
npm run dev:check

# If issues are found, run:
npm run db:start    # Start Supabase if needed
npm run db:seed     # Refresh data if needed

# Start developing
npm run dev
```

### Working with Database Changes

When someone adds new migrations:

```bash
git pull origin main
npm run db:push     # Apply new migrations
npm run db:types    # Update TypeScript types
```

When you need fresh data:

```bash
npm run db:seed     # Re-seed from production
```

## 🎯 Ensuring Team Consistency

### For Team Leads

**1. Onboarding Checklist**

- [ ] New developer has completed `npm run dev:setup:complete`
- [ ] New developer can access http://localhost:5173
- [ ] New developer can access Supabase Studio at http://127.0.0.1:54323
- [ ] New developer has seeded data (check with `npm run dev:check`)

**2. Regular Team Sync**

- Run `npm run dev:check` during team meetings
- Ensure everyone has consistent data
- Address any environment issues collectively

**3. When Adding New Features**

- Update the `EXPECTED_TABLES` in `scripts/check-dev-setup.js` if adding critical tables
- Update seeding scripts if new data is required for development
- Document any new environment variables needed

### For Developers

**Daily Health Check**

```bash
npm run dev:check
```

This command checks:

- ✅ Environment files exist and are correct
- ✅ Dependencies are installed
- ✅ Local Supabase is running
- ✅ Database schema is up to date
- ✅ Database has sufficient seeded data

**When Things Go Wrong**

```bash
# Nuclear option - reset everything
npm run db:stop
npm run db:start
npm run db:reset
npm run db:seed

# Or use the complete setup again
npm run dev:setup:complete --force
```

## 📊 Data Consistency Strategy

### Seeding Strategy

- **Production Data**: We seed from production to ensure realistic development data
- **Automatic Filtering**: System tables (auth, storage) are automatically excluded
- **Batch Processing**: Large datasets are processed in batches to avoid timeouts
- **Error Recovery**: Failed table seeding doesn't stop the entire process

### Data Refresh Schedule

- **Weekly**: Recommended to refresh data weekly for active development
- **Before Major Features**: Refresh data before starting work on major features
- **After Schema Changes**: Always refresh after significant database changes

### Handling Sensitive Data

- Production passwords and secrets are NOT copied
- User emails may be anonymized in the seeding process
- Local development uses separate OAuth credentials

## 🛠️ Troubleshooting Common Issues

### "Local Supabase won't start"

```bash
# Check Docker is running
docker ps

# Restart Docker Desktop if needed
# Then try again:
npm run db:start
```

### "Seeding fails with timeout"

```bash
# Try the faster CLI-based seeding
npm run db:seed:supabase

# Or seed specific tables only
npm run db:seed:tables organizations,agents
```

### "Environment variables not loading"

```bash
# Verify .env.local exists and has correct content
cat .env.local

# Restart your development server
npm run dev
```

### "Database schema mismatch"

```bash
# Reset and reapply all migrations
npm run db:reset

# Regenerate types
npm run db:types
```

### "Missing dependencies"

```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

## 🔄 Keeping Environments in Sync

### When Database Schema Changes

1. **Migration Author**: Ensure migration is tested locally
2. **Team Notification**: Announce schema changes in team chat
3. **Team Action**: Everyone runs `npm run db:push` after pulling

### When Seeding Data Changes

1. **Update Scripts**: Modify seeding scripts if needed
2. **Test Locally**: Verify seeding works with new schema
3. **Team Sync**: Everyone runs `npm run db:seed` to get fresh data

### When Environment Variables Change

1. **Update Documentation**: Update this guide and `.env.local` template
2. **Team Notification**: Announce new variables needed
3. **Verification**: Use `npm run dev:check` to verify everyone has new variables

## 📈 Advanced Usage

### Custom Seeding

```bash
# Seed only specific tables
npm run db:seed:tables "organizations,agents,conversations"

# Seed without clearing existing data
npm run db:seed:no-clear

# Preview what would be seeded
npm run db:seed:dry
```

### Development Modes

```bash
# Quick setup without seeding (faster for schema-only work)
npm run dev:setup:quick

# Force recreation of all files
npm run dev:setup:complete --force

# Quiet mode for CI/scripts
npm run dev:setup:complete --quiet
```

### Database Management

```bash
# View database logs
npm run db:logs

# Open Supabase Studio
npm run db:studio

# Check migration status
npm run db:status

# Create new migration
npm run db:new "migration_name"
```

## 🎯 Success Metrics

Your environment is properly set up when:

- ✅ `npm run dev:check` shows all green checkmarks
- ✅ You can access the app at http://localhost:5173
- ✅ You can see data in Supabase Studio at http://127.0.0.1:54323
- ✅ You have at least 1 organization and 1 agent in your local database
- ✅ TypeScript types are generated and up to date

## 🆘 Getting Help

1. **First**: Run `npm run dev:check` to see specific issues
2. **Second**: Try `npm run dev:setup:complete --force` to reset everything
3. **Third**: Check this troubleshooting guide
4. **Last Resort**: Ask in team chat with the output of `npm run dev:check`

## 📝 Contributing to This Guide

When you encounter and solve a new issue:

1. Document the problem and solution
2. Update the troubleshooting section
3. Consider if the setup scripts need updating
4. Share with the team

---

**Remember**: A consistent development environment leads to fewer bugs, faster development, and happier developers! 🎉
