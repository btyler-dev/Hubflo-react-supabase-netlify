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
