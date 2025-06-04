# Developer Database Setup Guide

## Quick Start (Recommended)

For daily development, use the smart sync that only updates when needed:

```bash
npm run db:sync:smart
```

For first-time setup or major issues, use the full setup:

```bash
npm run db:setup:dev
```

This ensures your local database has **all the same triggers and functions** as the remote production database.

## Why This Matters

Your local database needs to mirror the remote database exactly, including:

- ✅ All database functions (like `handle_new_user()`)
- ✅ All triggers (like `on_auth_user_created`)
- ✅ All tables and relationships
- ✅ All RLS policies

Without these, features like user signup, profile creation, and organization setup won't work locally.

## What the Scripts Do

### Smart Sync (`npm run db:sync:smart`) - Use Daily ⚡

**Super fast** - only updates when there are actual differences:

1. **Checks schema hash** (< 1 second)
2. **Skips if unchanged** (saves 2-3 minutes!)
3. **Only syncs when needed** (new migrations, missing triggers)
4. **Verifies critical triggers** exist
5. **Caches state** for next run

### Full Setup (`npm run db:setup:dev`) - Use for Issues 🔧

**Complete reset** - ensures everything matches remote:

1. **Stops and restarts** local Supabase
2. **Repairs migration history** to match remote
3. **Pulls complete schema** from remote database
4. **Applies all migrations** with triggers and functions
5. **Generates TypeScript types** for the frontend

## Common Issues & Solutions

### ❌ "User profile not created after signup"

**Problem**: Missing `on_auth_user_created` trigger
**Solution**: Run `npm run db:setup:dev`

### ❌ "Migration history mismatch"

**Problem**: Local migrations don't match remote
**Solution**: The setup script automatically repairs this

### ❌ "Function doesn't exist" errors

**Problem**: Missing database functions from remote
**Solution**: Run `npm run db:setup:dev` to pull all functions

### ❌ "Types are outdated"

**Problem**: TypeScript types don't match database schema
**Solution**: The setup script regenerates types automatically

## Manual Troubleshooting

If the automated script doesn't work, you can run these steps manually:

```bash
# 1. Stop and restart Supabase
supabase stop
supabase start

# 2. Pull remote schema
supabase db pull

# 3. Reset with all migrations
supabase db reset

# 4. Generate fresh types
supabase gen types typescript --local > src/types/database.types.ts
```

## Verifying Your Setup

After running the setup, test that everything works:

1. **Start the app**: `npm run dev`
2. **Try signing up** with a test account
3. **Check profile creation** - you should see user data in the database
4. **No console errors** related to database functions

## When to Run Database Setup

Run `npm run db:setup:dev` when:

- 🆕 **First time setting up** the project
- 🔄 **After pulling latest code** (if database changes were made)
- 🐛 **Experiencing database-related bugs** locally
- 🚀 **Before starting work on database-dependent features**

## Need Help?

If you're still having issues:

1. Check the database console logs: `npm run db:logs`
2. Verify Supabase is running: `supabase status`
3. Check if all services are healthy: `npm run db:check`

## Pro Tips

- **Always run database setup** before working on auth/user features
- **Keep your local database updated** by running the setup script regularly
- **Don't modify the initial schema directly** - use migrations instead
- **Test signup flows locally** before pushing changes
