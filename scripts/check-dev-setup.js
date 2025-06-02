#!/usr/bin/env node

/**
 * Developer Setup Checker
 *
 * This script ensures that all developers have a consistent local environment
 * by checking for required files, database state, and seeded data.
 */

import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables (.env.local takes priority)
dotenv.config({ path: join(__dirname, "../.env") });
dotenv.config({ path: join(__dirname, "../.env.local"), override: true });

// Colors for output
const colors = {
  red: "\x1b[0;31m",
  green: "\x1b[0;32m",
  yellow: "\x1b[1;33m",
  blue: "\x1b[0;34m",
  cyan: "\x1b[0;36m",
  reset: "\x1b[0m",
};

const log = {
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  step: (msg) => console.log(`${colors.cyan}🔍 ${msg}${colors.reset}`),
};

// Expected tables and minimum record counts for a "seeded" database
const EXPECTED_TABLES = {
  organizations: 1, // At least 1 organization
  agents: 1, // At least 1 agent
  conversations: 0, // Can be empty initially
  messages: 0, // Can be empty initially
  knowledge_bases: 0, // Can be empty initially
  // Add other critical tables here
};

// Required environment variables
const REQUIRED_ENV_VARS = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_ANON_KEY",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_SECRET",
];

class DevSetupChecker {
  constructor() {
    this.issues = [];
    this.warnings = [];
    this.localSupabase = null;
  }

  addIssue(message, fix = null) {
    this.issues.push({ message, fix });
  }

  addWarning(message, suggestion = null) {
    this.warnings.push({ message, suggestion });
  }

  async checkEnvironmentFiles() {
    log.step("Checking environment configuration...");

    // Check if .env.local exists
    const envLocalPath = join(__dirname, "../.env.local");
    if (!existsSync(envLocalPath)) {
      this.addIssue(
        "Missing .env.local file for local development",
        "Create .env.local file with local Supabase configuration (see docs/LOCAL_DEVELOPMENT_SETUP.md)",
      );
      return false;
    }

    log.success(".env.local file exists");

    // Check required environment variables
    const missingVars = REQUIRED_ENV_VARS.filter(
      (varName) => !process.env[varName],
    );
    if (missingVars.length > 0) {
      this.addIssue(
        `Missing required environment variables: ${missingVars.join(", ")}`,
        "Add missing variables to your .env.local file",
      );
      return false;
    }

    log.success("All required environment variables are set");

    // Check if using local URLs
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    if (
      !supabaseUrl?.includes("127.0.0.1") &&
      !supabaseUrl?.includes("localhost")
    ) {
      this.addWarning(
        "VITE_SUPABASE_URL is not pointing to local instance",
        "Update .env.local to use http://127.0.0.1:54321 for local development",
      );
    }

    return true;
  }

  async checkSupabaseStatus() {
    log.step("Checking local Supabase status...");

    try {
      const response = await fetch("http://127.0.0.1:54321/health");
      if (!response.ok) {
        throw new Error("Health check failed");
      }

      log.success("Local Supabase is running");

      // Initialize Supabase client
      this.localSupabase = createClient(
        "http://127.0.0.1:54321",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0",
      );

      return true;
    } catch (error) {
      this.addIssue(
        "Local Supabase is not running",
        'Run "npm run db:start" to start local Supabase',
      );
      return false;
    }
  }

  async checkDatabaseSchema() {
    log.step("Checking database schema...");

    if (!this.localSupabase) {
      return false;
    }

    try {
      // Check if migrations have been applied by looking for key tables
      const { data: tables, error } = await this.localSupabase
        .rpc("get_table_names")
        .catch(() => {
          // Fallback: try to query a known table
          return this.localSupabase
            .from("organizations")
            .select("count", { count: "exact", head: true });
        });

      if (error && error.code === "PGRST116") {
        this.addIssue(
          "Database schema not initialized (missing tables)",
          'Run "npm run db:reset" to apply migrations',
        );
        return false;
      }

      log.success("Database schema is initialized");
      return true;
    } catch (error) {
      this.addIssue(
        "Cannot verify database schema",
        'Run "npm run db:reset" to ensure migrations are applied',
      );
      return false;
    }
  }

  async checkSeededData() {
    log.step("Checking seeded data...");

    if (!this.localSupabase) {
      return false;
    }

    let hasMinimumData = true;
    const tableStatus = {};

    for (const [tableName, minCount] of Object.entries(EXPECTED_TABLES)) {
      try {
        const { count, error } = await this.localSupabase
          .from(tableName)
          .select("*", { count: "exact", head: true });

        if (error) {
          log.warning(`Could not check table ${tableName}: ${error.message}`);
          continue;
        }

        tableStatus[tableName] = count || 0;

        if (count < minCount) {
          hasMinimumData = false;
        }
      } catch (error) {
        log.warning(`Error checking ${tableName}: ${error.message}`);
      }
    }

    // Display table status
    console.log("\n📊 Database Table Status:");
    for (const [table, count] of Object.entries(tableStatus)) {
      const expected = EXPECTED_TABLES[table];
      const status = count >= expected ? "✅" : "⚠️ ";
      console.log(`   ${status} ${table}: ${count} records (min: ${expected})`);
    }

    if (!hasMinimumData) {
      this.addWarning(
        "Database appears to be empty or missing critical data",
        'Run "npm run db:seed" to populate with data from remote',
      );
      return false;
    }

    log.success("Database has sufficient seeded data");
    return true;
  }

  async checkNodeModules() {
    log.step("Checking dependencies...");

    const nodeModulesPath = join(__dirname, "../node_modules");
    if (!existsSync(nodeModulesPath)) {
      this.addIssue(
        "Node modules not installed",
        'Run "npm install" to install dependencies',
      );
      return false;
    }

    // Check for critical packages
    const criticalPackages = ["@supabase/supabase-js", "react", "vite"];
    for (const pkg of criticalPackages) {
      const pkgPath = join(nodeModulesPath, pkg);
      if (!existsSync(pkgPath)) {
        this.addIssue(
          `Missing critical package: ${pkg}`,
          'Run "npm install" to install missing dependencies',
        );
        return false;
      }
    }

    log.success("Dependencies are installed");
    return true;
  }

  async generateSetupReport() {
    console.log(`\n${colors.cyan}🔍 Developer Setup Report${colors.reset}`);
    console.log("=".repeat(50));

    const checks = [
      { name: "Environment Files", fn: () => this.checkEnvironmentFiles() },
      { name: "Dependencies", fn: () => this.checkNodeModules() },
      { name: "Supabase Status", fn: () => this.checkSupabaseStatus() },
      { name: "Database Schema", fn: () => this.checkDatabaseSchema() },
      { name: "Seeded Data", fn: () => this.checkSeededData() },
    ];

    let allPassed = true;

    for (const check of checks) {
      const passed = await check.fn();
      if (!passed) allPassed = false;
    }

    // Report issues
    if (this.issues.length > 0) {
      console.log(`\n${colors.red}🚨 Issues Found:${colors.reset}`);
      this.issues.forEach((issue, index) => {
        console.log(
          `\n${index + 1}. ${colors.red}${issue.message}${colors.reset}`,
        );
        if (issue.fix) {
          console.log(`   💡 Fix: ${issue.fix}`);
        }
      });
    }

    // Report warnings
    if (this.warnings.length > 0) {
      console.log(`\n${colors.yellow}⚠️  Warnings:${colors.reset}`);
      this.warnings.forEach((warning, index) => {
        console.log(
          `\n${index + 1}. ${colors.yellow}${warning.message}${colors.reset}`,
        );
        if (warning.suggestion) {
          console.log(`   💡 Suggestion: ${warning.suggestion}`);
        }
      });
    }

    // Final status
    console.log("\n" + "=".repeat(50));
    if (allPassed && this.issues.length === 0) {
      log.success("🎉 Your development environment is ready!");
      console.log(`\n${colors.green}Next steps:${colors.reset}`);
      console.log('• Run "npm run dev" to start developing');
      console.log("• Access your app at http://localhost:5173");
      console.log("• Access Supabase Studio at http://127.0.0.1:54323");
    } else {
      log.error("❌ Setup issues found. Please fix the issues above.");
      console.log(`\n${colors.blue}Quick fix commands:${colors.reset}`);
      console.log("• npm install                    # Install dependencies");
      console.log("• npm run db:start              # Start local Supabase");
      console.log("• npm run db:reset              # Apply migrations");
      console.log("• npm run db:seed               # Seed with data");
      console.log("• npm run dev:setup:complete    # Run complete setup");
    }

    return allPassed && this.issues.length === 0;
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const checker = new DevSetupChecker();

  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
${colors.cyan}Developer Setup Checker${colors.reset}

Usage: npm run dev:check [options]

Options:
  --help, -h     Show this help message
  --fix          Automatically attempt to fix common issues
  --quiet        Only show errors and warnings

This script checks if your local development environment is properly configured:
• Environment files (.env.local)
• Dependencies (node_modules)
• Local Supabase status
• Database schema (migrations applied)
• Seeded data (minimum required data)
`);
    return;
  }

  const isReady = await checker.generateSetupReport();

  if (args.includes("--fix") && !isReady) {
    console.log(
      `\n${colors.blue}🔧 Attempting automatic fixes...${colors.reset}`,
    );
    // Could implement auto-fix logic here
    log.info(
      "Auto-fix not implemented yet. Please run the suggested commands manually.",
    );
  }

  process.exit(isReady ? 0 : 1);
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { DevSetupChecker };
