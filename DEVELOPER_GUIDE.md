# Developer Guide - Migration & Git Hooks

## 🚀 Quick Start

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

### 🟢 Current Mode: Developer-Friendly (Default)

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

- ❌ No migration validation at all
- 🎨 Only code formatting and linting
- 🧹 Pure code quality focus

### 🚫 Validation Off (Emergency Mode)

```bash
npm run husky:off
```

- ❌ No validation whatsoever
- 🚨 Emergency use only
- ⚡ Instant commits

### 🔴 Normal Mode (Balanced)

```bash
npm run husky:normal
```

- ✅ Validates migrations with user prompts
- 🧪 Tests migration execution (optional)
- 🎨 Code formatting and linting
- 💡 Developer-friendly warnings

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
