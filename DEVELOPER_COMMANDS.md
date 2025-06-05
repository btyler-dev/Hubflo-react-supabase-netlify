# Developer Commands - Simple Guide

## 🚀 The Only 3 Commands You Need

### 1. **Check if everything is OK**

```bash
npm run dev:health
```

Quick 2-second check. If it says "Everything looks good!", you're ready to develop.

### 2. **Fix everything automatically**

```bash
npm run dev:fix
```

If health check fails, run this. It gets everything from remote and fixes all issues.

### 3. **Start development**

```bash
npm run dev
```

Smart start - automatically checks health and fixes issues before starting the dev server.

---

## 🎯 Common Scenarios

**First time setting up?**

```bash
npm run dev:fix    # Gets everything from remote
npm run dev        # Starts development
```

**Something broken?**

```bash
npm run dev:health # See what's wrong
npm run dev:fix    # Fix it
```

**Just want to start developing?**

```bash
npm run dev        # This does everything
```

---

## 🧠 What These Commands Do

- **`dev:health`** - Checks if Supabase is running and has data
- **`dev:fix`** - Gets complete database from remote (triggers, functions, data)
- **`dev`** - Smart start that auto-fixes if needed

## 💡 Pro Tips

1. **Just use `npm run dev`** - it's now the smart version that auto-fixes!
2. **When in doubt, run `dev:fix`** - it solves 99% of issues
3. **`dev:health` is your friend** - run it anytime to see status

---

## 🔧 Behind the Scenes

These commands use the proven solutions documented in our memory:

- Complete remote database sync (gets ALL triggers and functions)
- Smart validation that checks for missing components
- Auto-fix capabilities that prevent the "missing trigger" issues

**This prevents the auth trigger issue that caused signup failures!**
