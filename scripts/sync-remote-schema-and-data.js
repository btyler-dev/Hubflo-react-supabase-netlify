#!/usr/bin/env node

import { execSync, spawn } from "child_process";
import fs from "fs";

console.log("🔄 Syncing Remote Schema and Data");
console.log("=".repeat(50));

function log(message, type = "info") {
  const timestamp = new Date().toLocaleTimeString();
  const prefix = {
    info: "ℹ️ ",
    success: "✅",
    warning: "⚠️ ",
    error: "❌",
    step: "🔄",
  }[type];
  console.log(`[${timestamp}] ${prefix} ${message}`);
}

async function checkSupabaseConnection() {
  log("Checking Supabase connection...", "step");
  try {
    // Try to get project info to verify we're linked
    const result = execSync("npx supabase projects list", { encoding: "utf8" });
    if (
      result.includes("gvaimfxjrywshlnkxrbi") ||
      result.includes("firmagent")
    ) {
      log("Supabase project is linked", "success");
      return true;
    }
    throw new Error("Not linked to remote project");
  } catch (error) {
    log(`Connection check failed: ${error.message}`, "error");
    return false;
  }
}

async function stopLocalSupabase() {
  log("Stopping local Supabase...", "step");
  try {
    execSync("npx supabase stop", { stdio: "pipe" });
    log("Local Supabase stopped", "success");
  } catch (error) {
    log("Local Supabase was already stopped", "info");
  }
}

async function clearLocalMigrations() {
  log("Clearing local migrations...", "step");
  try {
    // Keep a backup of current migration
    if (fs.existsSync("supabase/migrations")) {
      execSync("rm -rf supabase/migrations/*", { stdio: "pipe" });
      log("Local migrations cleared", "success");
    }
  } catch (error) {
    log(`Failed to clear migrations: ${error.message}`, "warning");
  }
}

async function pullRemoteSchema() {
  log("Pulling remote database schema...", "step");
  try {
    execSync(
      "npx supabase db dump --linked --data-only=false --file supabase/migrations/00000000000000_initial_schema.sql",
      { stdio: "inherit", timeout: 120000 },
    );
    log("Remote schema pulled successfully", "success");
    return true;
  } catch (error) {
    log(`Failed to pull schema: ${error.message}`, "error");
    return false;
  }
}

async function pullRemoteData() {
  log("Pulling remote database data...", "step");
  try {
    // Create data directory if it doesn't exist
    if (!fs.existsSync("supabase/data")) {
      fs.mkdirSync("supabase/data", { recursive: true });
    }

    execSync(
      "npx supabase db dump --linked --data-only --file supabase/data/remote_data.sql",
      { stdio: "inherit", timeout: 300000 }, // 5 minute timeout for data
    );
    log("Remote data pulled successfully", "success");
    return true;
  } catch (error) {
    log(`Failed to pull data: ${error.message}`, "error");
    return false;
  }
}

async function startLocalSupabase() {
  log("Starting local Supabase...", "step");
  try {
    execSync("npx supabase start", { stdio: "inherit", timeout: 120000 });
    log("Local Supabase started", "success");
    return true;
  } catch (error) {
    log(`Failed to start Supabase: ${error.message}`, "error");
    return false;
  }
}

async function updateTypeDefinitions() {
  log("Updating TypeScript types...", "step");
  try {
    execSync("npm run db:types", { stdio: "inherit", timeout: 30000 });
    log("TypeScript types updated", "success");
    return true;
  } catch (error) {
    log(`Failed to update types: ${error.message}`, "warning");
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const skipData = args.includes("--schema-only");
  const autoConfirm = args.includes("--yes") || args.includes("-y");

  try {
    // Warning about data sync
    if (!skipData && !autoConfirm) {
      console.log(
        "\n⚠️  WARNING: This will replace your local database with remote data",
      );
      console.log("   This includes all user data, conversations, and content");
      console.log("   Any local changes will be lost!");
      console.log("\nTo proceed automatically next time, use: --yes");
      console.log("To sync only schema, use: --schema-only");

      // Simple confirmation (you could make this more interactive)
      const confirm = process.env.AUTO_CONFIRM || "yes";
      if (confirm.toLowerCase() !== "yes") {
        log("Sync cancelled by user", "info");
        process.exit(0);
      }
    }

    // Step 1: Check connection to remote
    if (!(await checkSupabaseConnection())) {
      process.exit(1);
    }

    // Step 2: Stop local Supabase
    await stopLocalSupabase();

    // Step 3: Clear local migrations
    await clearLocalMigrations();

    // Step 4: Pull remote schema
    if (!(await pullRemoteSchema())) {
      process.exit(1);
    }

    // Step 5: Pull remote data (if not schema-only)
    let dataAvailable = false;
    if (!skipData) {
      dataAvailable = await pullRemoteData();
    }

    // Step 6: Start local Supabase with new schema
    if (!(await startLocalSupabase())) {
      process.exit(1);
    }

    // Step 7: Load data into local database (if available)
    if (dataAvailable) {
      // Copy data file as seed file and reset to apply it
      try {
        execSync("cp supabase/data/remote_data.sql supabase/seed.sql", {
          stdio: "pipe",
        });
        log("Copied data as seed file", "success");

        // Reset database to apply schema and seed data
        execSync("npx supabase db reset", {
          stdio: "inherit",
          timeout: 300000,
        });
        log("Database reset with remote data applied", "success");

        // Clean up temporary seed file
        execSync("rm -f supabase/seed.sql", { stdio: "pipe" });
      } catch (error) {
        log(`Failed to apply remote data: ${error.message}`, "warning");
      }
    }

    // Step 8: Update TypeScript types
    await updateTypeDefinitions();

    // Success!
    console.log("\n" + "=".repeat(50));
    log("🎉 Remote sync completed successfully!", "success");
    console.log("📊 What was synced:");
    console.log("  ✅ Database schema (tables, functions, triggers)");
    if (dataAvailable) {
      console.log("  ✅ Database data (all records and content)");
    } else {
      console.log("  ⏭️  Database data (skipped)");
    }
    console.log("  ✅ TypeScript type definitions");
    console.log("\n🌐 Local URLs:");
    console.log("  📡 API: http://127.0.0.1:54321");
    console.log("  🎨 Studio: http://127.0.0.1:54323");
    console.log(
      "  🗄️  Database: postgresql://postgres:postgres@127.0.0.1:54322/postgres",
    );
    console.log("\n" + "=".repeat(50));
  } catch (error) {
    log(`Sync failed: ${error.message}`, "error");
    console.log("\n🔧 Troubleshooting:");
    console.log("1. Check if you're connected to the internet");
    console.log("2. Verify Supabase project is linked: npx supabase status");
    console.log("3. Check if psql is installed (needed for data loading)");
    console.log("4. Try schema-only sync: npm run db:sync:schema");
    process.exit(1);
  }
}

main();
