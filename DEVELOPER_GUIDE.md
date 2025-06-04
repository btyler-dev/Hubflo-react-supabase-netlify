# Developer Guide - Migration & Git Hooks

## 🚀 Quick Start

### **NEW: Smart Development Mode**

```bash
# This will automatically check and start the database if needed
npm run dev
```

The `dev` script now:

- ✅ **Automatically checks** if Supabase is running
- 🚀 **Auto-starts** Supabase if it's not running
- ⏳ **Waits** for all services to be healthy
- 🎯 **Then starts** your Vite development server
- 🛡️ **Handles cleanup** when you stop the server

### Alternative Development Options

```bash
# Quick start without database checks (if you know DB is running)
npm run dev:quick

# Just the database operations
npm run db:check    # Check and auto-start if needed
npm run db:start    # Manual start
npm run db:stop     # Stop database
npm run db:restart  # Restart database
npm run db:studio   # Open Supabase Studio
```

### Database Operations

```bash
# Create a new migration
npm run db:new "add_user_preferences"

# Reset and apply all migrations
npm run db:setup

# Validate migration files
npm run db:validate

# Generate TypeScript types
npm run db:types
```

## 🛡️ Git Hook Validation Levels

Choose the validation level that works best for your workflow:

### 🔴 Current Mode: Robust Migration Testing (DEFAULT)

- ✅ **Tests migration execution** when migration files are changed
- 🧪 **Resets and applies migrations** to verify they work
- 📋 **Validates file naming and structure**
- 🎨 **Auto-formats code**
- 🛡️ **Prevents broken migrations from being committed**
- ⚠️ **Requires database to be running for migration commits**

### 🟢 Normal Mode: Developer-Friendly

```bash
npm run husky:normal
```

- ✅ Validates migration file naming and structure
- ⚠️ Warns about potential issues but asks before blocking
- 🎨 Auto-formats code
- 💡 Provides helpful suggestions

### 🟡 Minimal Mode (Quick Development)

```bash
npm run husky:minimal
```

- ✅ Only validates migration file names and basic structure
- 🎨 Auto-formats code
- ❌ No execution testing
- 🚀 Fastest commits with migration safety

### 🟠 Ultra-Minimal Mode (Almost No Validation)

```bash
npm run husky:ultra
```

- ⚠️ Only warns about obviously wrong migration file names
- 🎨 Auto-formats code quietly
- ❌ No migration validation
- 🏃‍♂️ Even faster commits

### 🔵 Code-Only Mode (No Migration Checks)

```bash
npm run husky:code-only
```

- 🎨 Only runs code formatting and linting
- ❌ No migration validation at all
- ⚡ Fastest possible commits

### 🚫 Disable All Hooks

```bash
npm run husky:off
```

- ❌ No validation whatsoever
- 🏃‍♂️💨 Instant commits

### 🔄 Switch Back to Normal

```bash
npm run husky:normal
```

## 🔄 Typical Developer Workflow

### **Starting Work:**

```bash
# Single command - handles everything!
npm run dev
```

This automatically:

1. Checks if database is running
2. Starts Supabase if needed
3. Waits for services to be ready
4. Generates TypeScript types
5. Starts your development server

### **Creating Migrations:**

```bash
# Create new migration
npm run db:new "add_user_preferences"

# Edit the migration file (migrations are auto-validated on commit)
# Test locally - your dev environment is already running!

# Commit (Husky will validate migration format)
git add . && git commit -m "migration: add user preferences"
```

### **🔬 Robust Migration Validation Process:**

When you commit migration files, the system automatically:

1. **📋 Validates File Structure** - Checks naming conventions and basic syntax
2. **🔍 Checks Database Availability** - Ensures your local database is running
3. **🧪 Tests Migration Execution** - Runs `db:reset` and `db:push` to verify migrations work
4. **✅ Prevents Broken Commits** - Blocks the commit if migrations fail

**What happens if database is not running:**

```
❌ Database not available for migration testing.
💡 Please start your database: npm run db:start
🤔 Do you want to commit without testing migrations? [y/N]
```

**What happens if migrations fail:**

```
❌ Migration execution test failed!
💡 Your migrations have errors. Please fix them before committing.
🔧 Try: npm run db:setup to debug
```

### **🚀 Quick Migration Workflow:**

```bash
# Start development (auto-starts database)
npm run dev

# Create migration
npm run db:new "add_user_table"

# Edit migration file with proper SQL
# Test manually (optional)
npm run db:setup

# Commit (automatic validation)
git add . && git commit -m "migration: add user table"
# ✅ Migration automatically tested and validated!
```

### **If You Have Issues:**

```bash
# Database not starting?
npm run db:restart

# Migration validation failing?
npm run db:validate

# Want to start fresh?
npm run db:stop
npm run dev  # Will auto-start clean database
```

## 🎯 What This Solves

### **Before:**

```bash
# Old painful workflow
supabase start          # Wait... is it running?
npm run db:types        # Generate types
npm run dev             # Finally start coding
# Database dies randomly, have to restart everything
```

### **Now:**

```bash
# New smooth workflow
npm run dev             # Everything just works!
```

## 🚨 Troubleshooting

### **"Database check failed"**

- Check if Docker is running
- Try: `npm run db:restart`
- Check: `docker ps` to see running containers

### **"Migration validation failed"**

- Run: `npm run db:validate` to see specific issues
- Check migration file naming: `YYYYMMDDHHMMSS_description.sql`
- Ensure proper SQL syntax

### **"Port already in use"**

- Something else is using port 54321
- Stop: `npm run db:stop`
- Find process: `lsof -i :54321`
- Kill process and restart

## 🎉 Benefits

1. **🚀 Zero-friction development** - One command to start everything
2. **🛡️ Migration safety** - Validation before commits
3. **📱 Always up-to-date types** - Auto-generated on database changes
4. **🔄 Flexible validation** - Choose your preferred strictness level
5. **👥 Team consistency** - Everyone uses the same workflow

---

_Happy coding! 🎨 Your database is now as easy to start as your frontend._

## 📝 Commit Messages

### For Migration Changes

The system will detect migration files and provide helpful suggestions:

```bash
# Good examples (not enforced, just suggested):
git commit -m "Add user preferences table"
git commit -m "migration: fix user_profiles constraint"
git commit -m "feat(database): add subscription tracking"
```

### Regular Commits

No strict format required! Just keep it reasonable (under 200 characters).

## 🗃️ Migration Best Practices

### Creating Migrations

```sql
-- ✅ Always use IF NOT EXISTS
CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  preferences JSONB DEFAULT '{}'
);

-- ✅ Add comments
COMMENT ON TABLE user_preferences IS 'Stores user preference settings';

-- ✅ Create indexes safely
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id
ON user_preferences(user_id);
```

### Testing Locally

```bash
# Test your migration
npm run db:setup

# Check migration status
npm run db:status

# If issues, auto-fix common problems
npm run db:fix
```

## 🛠️ Troubleshooting

### "Migration execution test failed"

This usually means local Supabase setup issues:

```bash
# Fix local setup
npm run db:setup

# Or just proceed if you're confident
# The hook will ask if you want to continue
```

### "Migration validation failed"

Fix common naming and structure issues:

```bash
npm run db:fix
```

### "Types out of sync"

Update TypeScript types:

```bash
npm run db:types
git add src/types/database.types.ts
```

## 🎯 FAQ

**Q: The hooks are too strict, can I disable them?**
A: Switch to minimal mode: `npm run husky:minimal`

**Q: I need to commit quickly without validation**
A: Use `git commit --no-verify -m "your message"`

**Q: How do I switch back to normal validation?**
A: Run `npm run husky:normal`

**Q: Can I customize the validation?**
A: Yes! Edit the files in `.husky/` directory

## 🚨 Emergency Bypass

If you need to bypass all validation in an emergency:

```bash
git commit --no-verify -m "emergency fix"
git push --no-verify
```

_Use sparingly - the validation is there to help!_

## Getting Started

This guide helps developers set up and work with the Firmagent project locally.

## Environment Variables Setup for Local Development

### 1. Supabase Edge Functions Environment Variables

**Important**: Local Supabase Edge Functions do NOT automatically inherit environment variables from your cloud Supabase instance. You must configure them separately.

#### Setting up `supabase/.env`

1. Copy the example file:

   ```bash
   cp supabase/.env.example supabase/.env
   ```

2. Fill in the required values in `supabase/.env`:

**Required Environment Variables:**

| Variable                    | Description                         | Where to get it                                               |
| --------------------------- | ----------------------------------- | ------------------------------------------------------------- |
| `OPENAI_API_KEY`            | OpenAI API key for AI functionality | [OpenAI Dashboard](https://platform.openai.com/api-keys)      |
| `SUPABASE_ANON_KEY`         | Local Supabase anonymous key        | Run `supabase status` after `supabase start`                  |
| `SUPABASE_SERVICE_ROLE_KEY` | Local Supabase service role key     | Run `supabase status` after `supabase start`                  |
| `RESEND_API_KEY`            | Email service API key               | [Resend Dashboard](https://resend.com/api-keys)               |
| `STRIPE_SECRET_KEY`         | Stripe test secret key              | [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys) |
| `STRIPE_WEBHOOK_SECRET`     | Stripe webhook secret               | [Stripe Webhooks](https://dashboard.stripe.com/test/webhooks) |
| `GOOGLE_CLIENT_ID`          | Google OAuth client ID              | [Google Cloud Console](https://console.cloud.google.com/)     |
| `GOOGLE_SECRET`             | Google OAuth client secret          | [Google Cloud Console](https://console.cloud.google.com/)     |

**Optional Environment Variables:**

| Variable            | Description          | Default                                    |
| ------------------- | -------------------- | ------------------------------------------ |
| `FIRECRAWL_API_KEY` | Web crawling service | Only needed if using web crawling features |
| `DEBUG`             | Enable debug logging | `false`                                    |

#### Getting Local Supabase Keys

After starting your local Supabase instance:

```bash
supabase start
supabase status
```

You'll see output like:

```
API URL: http://localhost:54321
anon key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
service_role key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Use these keys in your `supabase/.env` file.

#### Important Notes

- **Never commit real API keys**: The `supabase/.env` file should be git-ignored
- **Use test keys only**: For Stripe, always use test keys (starting with `sk_test_`) in local development
- **Restart required**: After updating `.env`, restart Supabase:
  ```bash
  supabase stop
  supabase start
  ```

### 2. Frontend Environment Variables

The frontend uses a separate `.env` file in the project root. See the main `.env` file for frontend configuration.

## Common Edge Function Issues

### Environment Variable Not Found

```
Error: Missing OpenAI API key in environment variables
```

**Solution**: Ensure the variable is set in `supabase/.env` and restart Supabase.

### Supabase Connection Issues

```
Error: Missing Supabase credentials
```

**Solution**:

1. Check `SUPABASE_URL=http://localhost:54321` (not your cloud URL)
2. Ensure `SUPABASE_SERVICE_ROLE_KEY` is set correctly
3. Verify local Supabase is running with `supabase status`

### 3. Automatic Environment Check

The development server automatically checks your Edge Functions environment variables when you run `npm run dev`. If any critical variables are missing or still contain placeholder values, you'll see a detailed warning with instructions to fix them.

**Development Server Options:**

```bash
npm run dev                          # Normal start with all checks
npm run dev -- --skip-env-check     # Skip Edge Functions env check (temporary)
npm run dev -- --sync               # Start with remote database sync
npm run dev -- --schema-only        # Start with schema sync only
```

### 4. Testing Edge Functions Locally

You can test Edge Functions locally using curl or your preferred HTTP client:

```bash
# Example: Test chat-with-agent function
curl -X POST http://localhost:54321/functions/v1/chat-with-agent \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"agent": {"id": "test"}, "messages": [{"role": "user", "content": "Hello"}]}'
```

## Database Setup

// ... existing database setup content ...
