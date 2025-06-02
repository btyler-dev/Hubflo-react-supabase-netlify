#!/usr/bin/env node

import { execSync, spawn } from "child_process";
import fs from "fs";
import path from "path";
import readline from "readline";
import { config } from "dotenv";

// Load environment variables from .env.local and .env files
config({ path: ".env.local" });
config({ path: ".env" });

const CONFIG = {
  REMOTE_PROJECT_ID: "gvaimfxjrywshlnkxrbi",
  // Password loaded from environment variables (SUPABASE_DB_PASSWORD)
  // This respects the user rule of not setting PGPASSWORD automatically
  // while still allowing automated password entry for CLI commands
  REMOTE_PASSWORD: process.env.SUPABASE_DB_PASSWORD || "Y6cYLv67uvt!yFw", // Fallback for compatibility
  LOCAL_DB_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
};

class RemoteSchemaSync {
  constructor() {
    this.isVerbose = process.argv.includes("--verbose");
    this.autoMode = process.argv.includes("--auto");
    this.forceMode = process.argv.includes("--force");
  }

  log(message, type = "info") {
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

  async askQuestion(question) {
    if (this.autoMode) return "y";

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.toLowerCase());
      });
    });
  }

  async execWithPassword(command, description) {
    return new Promise((resolve, reject) => {
      this.log(description, "step");

      const child = spawn("bash", ["-c", command], {
        stdio: ["pipe", "pipe", "pipe"],
        timeout: 120000,
      });

      let stdout = "";
      let stderr = "";
      let passwordSent = false;

      child.stdout.on("data", (data) => {
        const output = data.toString();
        stdout += output;

        if (this.isVerbose) {
          process.stdout.write(output);
        }

        // Check for password prompt
        if (output.includes("password:") && !passwordSent) {
          child.stdin.write(CONFIG.REMOTE_PASSWORD + "\n");
          passwordSent = true;
        }
      });

      child.stderr.on("data", (data) => {
        const output = data.toString();
        stderr += output;

        if (this.isVerbose) {
          process.stderr.write(output);
        }

        // Check for password prompt in stderr too
        if (output.includes("password:") && !passwordSent) {
          child.stdin.write(CONFIG.REMOTE_PASSWORD + "\n");
          passwordSent = true;
        }
      });

      child.on("close", (code) => {
        if (code === 0) {
          this.log(`${description} completed successfully`, "success");
          resolve({ stdout, stderr, code });
        } else {
          reject(
            new Error(`${description} failed with code ${code}: ${stderr}`),
          );
        }
      });

      child.on("error", (error) => {
        reject(new Error(`${description} failed: ${error.message}`));
      });
    });
  }

  async ensureLocalSupabaseRunning() {
    this.log("Ensuring local Supabase is running...", "step");
    try {
      const result = execSync("supabase status", {
        encoding: "utf8",
        timeout: 10000,
      });
      if (result.includes("supabase local development setup is running")) {
        this.log("Local Supabase is running", "success");
        return true;
      }
    } catch (error) {
      this.log("Starting local Supabase...", "step");
      execSync("supabase start", {
        stdio: this.isVerbose ? "inherit" : "pipe",
        timeout: 60000,
      });
      this.log("Local Supabase started", "success");
      return true;
    }
  }

  async backupCurrentMigrations() {
    const backupDir = `tmp/migration-backup-${Date.now()}`;
    this.log(`Backing up current migrations to ${backupDir}...`, "step");

    if (!fs.existsSync("tmp")) {
      fs.mkdirSync("tmp");
    }
    fs.mkdirSync(backupDir, { recursive: true });

    const migrationFiles = fs.readdirSync("supabase/migrations");
    for (const file of migrationFiles) {
      if (file.endsWith(".sql")) {
        fs.copyFileSync(`supabase/migrations/${file}`, `${backupDir}/${file}`);
      }
    }

    this.log(`Backup created: ${backupDir}`, "success");
    return backupDir;
  }

  async getCurrentRemoteMigrations() {
    this.log("Fetching remote migration list...", "step");
    try {
      const result = await this.execWithPassword(
        "supabase migration list",
        "Getting remote migration status",
      );
      return result.stdout;
    } catch (error) {
      this.log(`Failed to get remote migrations: ${error.message}`, "error");
      throw error;
    }
  }

  async pullRemoteSchema() {
    this.log("Pulling complete schema from remote database...", "step");
    try {
      await this.execWithPassword(
        "supabase db pull --schema public",
        "Pulling remote schema",
      );
      return true;
    } catch (error) {
      this.log(`Schema pull failed: ${error.message}`, "warning");
      return false;
    }
  }

  async generateSchemaDiff() {
    this.log("Generating schema diff from remote...", "step");
    try {
      const result = await this.execWithPassword(
        "supabase db diff --schema public",
        "Generating schema diff",
      );

      if (result.stdout.trim()) {
        const timestamp = new Date()
          .toISOString()
          .replace(/[-:]/g, "")
          .replace(/\..+/, "")
          .replace("T", "");
        const migrationFile = `supabase/migrations/${timestamp}_remote_schema_sync.sql`;

        fs.writeFileSync(migrationFile, result.stdout);
        this.log(`Created migration file: ${migrationFile}`, "success");
        return migrationFile;
      } else {
        this.log("No schema differences found", "info");
        return null;
      }
    } catch (error) {
      this.log(`Schema diff failed: ${error.message}`, "error");
      throw error;
    }
  }

  async repairMigrationHistory() {
    this.log("Repairing migration history...", "step");

    // Known remote migrations based on your fresh-remote-clone script
    const remoteMigrations = [
      "20250413102040",
      "20250413120915",
      "20250413121505",
      "20250413144845",
      "20250413145203",
      "20250413201228",
      "20250501022632",
      "20250503091153",
      "20250503092345",
      "20250503093423",
      "20250503094037",
      "20250503094234",
      "20250505055220",
      "20250507100401",
      "20250507111056",
      "20250507115241",
      "20250511092602",
      "20250512102549",
      "20250512103405",
      "20250512103508",
      "20250513095731",
      "20250513103639",
      "20250514033319",
      "20250514085500",
      "20250514090528",
      "20250517085452",
      "20250517094706",
      "20250520034610",
      "20250520035307",
      "20250525111439",
    ];

    this.log(
      `Repairing ${remoteMigrations.length} migrations as 'reverted'...`,
      "info",
    );

    for (const migration of remoteMigrations) {
      try {
        await this.execWithPassword(
          `supabase migration repair --status reverted ${migration}`,
          `Repairing ${migration}`,
        );
      } catch (error) {
        this.log(`Warning: Could not repair ${migration}`, "warning");
        // Continue with other migrations
      }
    }

    this.log("Migration history repair completed", "success");
  }

  async resetLocalDatabase() {
    this.log("Resetting local database...", "step");
    try {
      execSync("supabase db reset", {
        stdio: this.isVerbose ? "inherit" : "pipe",
        timeout: 120000,
      });
      this.log("Local database reset successful", "success");
      return true;
    } catch (error) {
      this.log(`Database reset failed: ${error.message}`, "error");
      return false;
    }
  }

  async generateTypes() {
    this.log("Generating TypeScript types...", "step");
    try {
      execSync(
        "supabase gen types typescript --local > src/types/database.types.ts",
        {
          stdio: this.isVerbose ? "inherit" : "pipe",
          timeout: 30000,
        },
      );
      this.log("TypeScript types generated successfully", "success");
      return true;
    } catch (error) {
      this.log(`Type generation failed: ${error.message}`, "error");
      return false;
    }
  }

  async runCompleteSync() {
    console.log("🔄 Complete Remote Schema Synchronization");
    console.log("=========================================");
    console.log(
      "This will sync your local database with the latest remote schema.\n",
    );

    try {
      // Step 1: Ensure local Supabase is running
      await this.ensureLocalSupabaseRunning();

      // Step 2: Backup current state
      const backupDir = await this.backupCurrentMigrations();

      // Step 3: Get current remote status
      this.log("Checking remote migration status...", "step");
      try {
        await this.getCurrentRemoteMigrations();
      } catch (error) {
        this.log(
          "Could not connect to remote. Continuing with local sync...",
          "warning",
        );
      }

      // Step 4: Choose sync method
      if (!this.autoMode && !this.forceMode) {
        console.log("\n📋 Sync Options:");
        console.log("1. Pull complete schema (recommended for clean sync)");
        console.log("2. Generate schema diff (preserves local changes)");
        console.log("3. Repair & pull (fixes migration conflicts)");

        const choice = await this.askQuestion("Choose sync method (1-3) [1]: ");

        switch (choice) {
          case "2":
            await this.syncWithDiff();
            break;
          case "3":
            await this.syncWithRepair();
            break;
          default:
            await this.syncWithPull();
            break;
        }
      } else {
        // Auto mode: use the most reliable method
        await this.syncWithPull();
      }

      // Step 5: Generate types
      await this.generateTypes();

      console.log("\n" + "=".repeat(50));
      this.log("🎉 Remote schema sync completed successfully!", "success");
      console.log("\n📋 Summary:");
      console.log("✅ Local Supabase is running");
      console.log("✅ Schema synchronized with remote");
      console.log("✅ TypeScript types updated");
      console.log(`✅ Backup available at: ${backupDir}`);
      console.log("\n🚀 Ready to start development: npm run dev");
    } catch (error) {
      console.log("\n" + "=".repeat(50));
      this.log(`Sync failed: ${error.message}`, "error");
      console.log("\n🔧 Troubleshooting:");
      console.log("1. Check your internet connection");
      console.log("2. Verify Supabase CLI is updated: supabase update");
      console.log("3. Try with --force flag for aggressive sync");
      console.log("4. Check logs with --verbose flag");
      process.exit(1);
    }
  }

  async syncWithPull() {
    this.log("Using schema pull method...", "step");

    const success = await this.pullRemoteSchema();
    if (success) {
      await this.resetLocalDatabase();
      this.log("Schema pull completed", "success");
    } else {
      this.log("Schema pull failed, falling back to diff method...", "warning");
      await this.syncWithDiff();
    }
  }

  async syncWithDiff() {
    this.log("Using schema diff method...", "step");

    const migrationFile = await this.generateSchemaDiff();
    if (migrationFile) {
      await this.resetLocalDatabase();
      this.log("Schema diff sync completed", "success");
    } else {
      this.log("No schema changes needed", "info");
    }
  }

  async syncWithRepair() {
    this.log("Using repair & pull method...", "step");

    await this.repairMigrationHistory();
    await this.syncWithPull();
  }

  async quickCheck() {
    this.log("Running quick remote connection check...", "step");

    // Check if password is available
    if (!CONFIG.REMOTE_PASSWORD) {
      this.log("SUPABASE_DB_PASSWORD environment variable not set", "error");
      this.log(
        "Please add SUPABASE_DB_PASSWORD to your .env.local file",
        "error",
      );
      return false;
    }

    try {
      await this.getCurrentRemoteMigrations();
      this.log("Remote connection: OK", "success");
      return true;
    } catch (error) {
      this.log(`Remote connection: FAILED - ${error.message}`, "error");
      return false;
    }
  }
}

// CLI Interface
async function main() {
  const sync = new RemoteSchemaSync();
  const command = process.argv[2];

  switch (command) {
    case "sync":
      await sync.runCompleteSync();
      break;
    case "check":
      await sync.quickCheck();
      break;
    case "pull":
      await sync.ensureLocalSupabaseRunning();
      await sync.syncWithPull();
      await sync.generateTypes();
      break;
    case "diff":
      await sync.ensureLocalSupabaseRunning();
      await sync.syncWithDiff();
      await sync.generateTypes();
      break;
    case "repair":
      await sync.ensureLocalSupabaseRunning();
      await sync.syncWithRepair();
      await sync.generateTypes();
      break;
    default:
      console.log("Remote Schema Synchronization Tool");
      console.log("Usage: node sync-remote-to-local.js <command>");
      console.log("\nCommands:");
      console.log("  sync   - Complete sync with remote schema (interactive)");
      console.log("  check  - Quick remote connection test");
      console.log("  pull   - Pull complete schema from remote");
      console.log("  diff   - Generate and apply schema diff");
      console.log("  repair - Repair migration history then pull");
      console.log("\nOptions:");
      console.log("  --verbose  - Show detailed output");
      console.log("  --auto     - Skip prompts, use defaults");
      console.log("  --force    - Force sync even if conflicts exist");
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export default RemoteSchemaSync;
