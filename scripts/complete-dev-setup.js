#!/usr/bin/env node

/**
 * Complete Developer Setup Script
 *
 * This script automates the entire local development setup process:
 * 1. Checks prerequisites
 * 2. Creates environment files
 * 3. Starts Supabase
 * 4. Applies migrations
 * 5. Seeds database
 * 6. Verifies setup
 */

import { execSync, spawn } from "child_process";
import { existsSync, writeFileSync, readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { DevSetupChecker } from "./check-dev-setup.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Colors for output
const colors = {
  red: "\x1b[0;31m",
  green: "\x1b[0;32m",
  yellow: "\x1b[1;33m",
  blue: "\x1b[0;34m",
  cyan: "\x1b[0;36m",
  magenta: "\x1b[0;35m",
  reset: "\x1b[0m",
};

const log = {
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  step: (msg) => console.log(`${colors.cyan}🔧 ${msg}${colors.reset}`),
  header: (msg) => console.log(`${colors.magenta}🚀 ${msg}${colors.reset}`),
};

// Default .env.local content
const DEFAULT_ENV_LOCAL = `# Local Supabase Configuration
VITE_SUPABASE_URL="http://127.0.0.1:54321"
VITE_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"

# Service Role Key (for admin operations, keep secure)
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU"

# Email Configuration (you can use the same Resend key for local testing)
VITE_RESEND_API_KEY='re_LYwmLGDj_7kmsZSQRd892qoKYEJv8Sojf'

# Google OAuth Configuration (same as production or separate dev credentials)
GOOGLE_CLIENT_ID="473497301079-6sv16hpe3gmdii4rcbipd0id7igqm0mp.apps.googleusercontent.com"
GOOGLE_SECRET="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"

# Local Development URLs
VITE_APP_URL="http://localhost:5173"
VITE_API_URL="http://127.0.0.1:54321"

# Database Configuration
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
`;

class CompleteDevSetup {
  constructor(options = {}) {
    this.options = {
      skipSeed: false,
      skipEnvCheck: false,
      force: false,
      quiet: false,
      ...options,
    };
    this.steps = [];
    this.currentStep = 0;
  }

  async runCommand(command, description, options = {}) {
    const { cwd = process.cwd(), timeout = 300000 } = options;

    log.step(`${description}...`);

    try {
      const output = execSync(command, {
        cwd,
        encoding: "utf8",
        timeout,
        stdio: this.options.quiet ? "pipe" : "inherit",
      });

      log.success(`${description} completed`);
      return { success: true, output };
    } catch (error) {
      log.error(`${description} failed: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  async checkPrerequisites() {
    log.header("Checking Prerequisites");

    const checks = [
      { cmd: "node --version", name: "Node.js" },
      { cmd: "npm --version", name: "npm" },
      { cmd: "docker --version", name: "Docker" },
      { cmd: "supabase --version", name: "Supabase CLI" },
    ];

    let allGood = true;

    for (const check of checks) {
      try {
        const version = execSync(check.cmd, {
          encoding: "utf8",
          stdio: "pipe",
        }).trim();
        log.success(`${check.name}: ${version}`);
      } catch (error) {
        log.error(`${check.name} is not installed or not in PATH`);
        allGood = false;

        if (check.name === "Supabase CLI") {
          log.info("Install with: npm install -g supabase");
        } else if (check.name === "Docker") {
          log.info(
            "Install Docker Desktop from: https://www.docker.com/products/docker-desktop",
          );
        }
      }
    }

    if (!allGood) {
      throw new Error(
        "Missing prerequisites. Please install the required tools.",
      );
    }

    return true;
  }

  async setupEnvironmentFile() {
    log.header("Setting Up Environment File");

    const envLocalPath = join(__dirname, "../.env.local");

    if (existsSync(envLocalPath) && !this.options.force) {
      log.info(".env.local already exists, skipping creation");

      // Check if it has the required variables
      const content = readFileSync(envLocalPath, "utf8");
      const requiredVars = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"];
      const missingVars = requiredVars.filter(
        (varName) => !content.includes(varName),
      );

      if (missingVars.length > 0) {
        log.warning(
          `Missing variables in .env.local: ${missingVars.join(", ")}`,
        );
        log.info(
          "Consider updating your .env.local file with the template from docs/LOCAL_DEVELOPMENT_SETUP.md",
        );
      }

      return true;
    }

    try {
      writeFileSync(envLocalPath, DEFAULT_ENV_LOCAL);
      log.success(
        "Created .env.local file with local development configuration",
      );
      return true;
    } catch (error) {
      log.error(`Failed to create .env.local: ${error.message}`);
      return false;
    }
  }

  async installDependencies() {
    log.header("Installing Dependencies");

    const nodeModulesPath = join(__dirname, "../node_modules");
    if (existsSync(nodeModulesPath) && !this.options.force) {
      log.info("Dependencies already installed, skipping npm install");
      return true;
    }

    const result = await this.runCommand(
      "npm install",
      "Installing npm dependencies",
    );
    return result.success;
  }

  async startSupabase() {
    log.header("Starting Local Supabase");

    // Check if already running
    try {
      const response = await fetch("http://127.0.0.1:54321/health");
      if (response.ok) {
        log.info("Local Supabase is already running");
        return true;
      }
    } catch (error) {
      // Not running, need to start
    }

    const result = await this.runCommand(
      "supabase start",
      "Starting Supabase services",
      {
        timeout: 600000, // 10 minutes for Docker pulls
      },
    );

    if (result.success) {
      // Wait a bit for services to be fully ready
      log.step("Waiting for services to be ready...");
      await new Promise((resolve) => setTimeout(resolve, 10000));
    }

    return result.success;
  }

  async applyMigrations() {
    log.header("Setting Up Complete Database Schema from Remote");

    // Use the comprehensive dev setup script that gets everything from remote
    const result = await this.runCommand(
      "bash scripts/dev-db-setup.sh",
      "Setting up complete database with all triggers and functions from remote",
      {
        timeout: 600000, // 10 minutes for full setup
      },
    );

    if (!result.success) {
      log.warning("Full remote setup failed, trying local reset...");
      const fallbackResult = await this.runCommand(
        "supabase db reset --local",
        "Applying local migrations as fallback",
      );
      return fallbackResult.success;
    }

    return result.success;
  }

  async generateTypes() {
    log.header("Generating TypeScript Types");

    const result = await this.runCommand(
      "supabase gen types typescript --local > src/types/database.types.ts",
      "Generating types",
    );
    return result.success;
  }

  async seedDatabase() {
    if (this.options.skipSeed) {
      log.info("Skipping database seeding (--skip-seed flag)");
      return true;
    }

    log.header("Seeding Database");

    // First try a dry run to see what would be seeded
    log.step("Checking available data to seed...");
    const dryRunResult = await this.runCommand(
      "node scripts/seed-local-db.js --dry-run",
      "Checking seed data",
      {
        timeout: 60000,
      },
    );

    if (!dryRunResult.success) {
      log.warning("Could not check seed data, skipping seeding");
      return true;
    }

    // Now do the actual seeding
    const seedResult = await this.runCommand(
      "node scripts/seed-local-db.js",
      "Seeding database with remote data",
      {
        timeout: 300000, // 5 minutes
      },
    );

    return seedResult.success;
  }

  async verifySetup() {
    log.header("Verifying Setup");

    const checker = new DevSetupChecker();
    const isReady = await checker.generateSetupReport();

    return isReady;
  }

  async run() {
    console.log(`${colors.magenta}
╔══════════════════════════════════════════════════════════════╗
║                    🚀 Complete Dev Setup                     ║
║                                                              ║
║  This script will set up your complete local development    ║
║  environment with Supabase and seeded data.                 ║
╚══════════════════════════════════════════════════════════════╝
${colors.reset}`);

    const steps = [
      { name: "Prerequisites", fn: () => this.checkPrerequisites() },
      { name: "Environment File", fn: () => this.setupEnvironmentFile() },
      { name: "Dependencies", fn: () => this.installDependencies() },
      { name: "Supabase Services", fn: () => this.startSupabase() },
      { name: "Database Migrations", fn: () => this.applyMigrations() },
      { name: "TypeScript Types", fn: () => this.generateTypes() },
      { name: "Database Seeding", fn: () => this.seedDatabase() },
      { name: "Setup Verification", fn: () => this.verifySetup() },
    ];

    let completedSteps = 0;
    let failedSteps = [];

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      this.currentStep = i + 1;

      console.log(
        `\n${colors.cyan}[${this.currentStep}/${steps.length}] ${step.name}${colors.reset}`,
      );
      console.log("─".repeat(60));

      try {
        const success = await step.fn();
        if (success) {
          completedSteps++;
          log.success(`Step ${this.currentStep} completed: ${step.name}`);
        } else {
          failedSteps.push(step.name);
          log.error(`Step ${this.currentStep} failed: ${step.name}`);
        }
      } catch (error) {
        failedSteps.push(step.name);
        log.error(
          `Step ${this.currentStep} failed: ${step.name} - ${error.message}`,
        );
      }
    }

    // Final report
    console.log(`\n${colors.magenta}
╔══════════════════════════════════════════════════════════════╗
║                        Setup Complete                        ║
╚══════════════════════════════════════════════════════════════╝
${colors.reset}`);

    console.log(`\n📊 Setup Summary:`);
    console.log(`✅ Completed: ${completedSteps}/${steps.length} steps`);

    if (failedSteps.length > 0) {
      console.log(`❌ Failed: ${failedSteps.join(", ")}`);
      console.log(
        `\n${colors.yellow}Some steps failed. You may need to run them manually:${colors.reset}`,
      );
      console.log("• npm install");
      console.log("• npm run db:start");
      console.log("• npm run db:reset");
      console.log("• npm run db:seed");
    } else {
      console.log(
        `\n${colors.green}🎉 All steps completed successfully!${colors.reset}`,
      );
      console.log(
        `\n${colors.cyan}Your development environment is ready:${colors.reset}`,
      );
      console.log("• Application: http://localhost:5173");
      console.log("• Supabase Studio: http://127.0.0.1:54323");
      console.log(
        "• Database: postgresql://postgres:postgres@127.0.0.1:54322/postgres",
      );
      console.log(`\n${colors.green}Next steps:${colors.reset}`);
      console.log('• Run "npm run dev" to start developing');
      console.log('• Run "npm run dev:check" anytime to verify your setup');
    }

    return failedSteps.length === 0;
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);

  const options = {
    skipSeed: args.includes("--skip-seed"),
    skipEnvCheck: args.includes("--skip-env-check"),
    force: args.includes("--force"),
    quiet: args.includes("--quiet"),
  };

  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
${colors.cyan}Complete Developer Setup${colors.reset}

Usage: npm run dev:setup:complete [options]

Options:
  --skip-seed        Skip database seeding step
  --skip-env-check   Skip environment file checks
  --force            Force recreation of files that already exist
  --quiet            Reduce output verbosity
  --help, -h         Show this help message

This script automates the complete local development setup:
• Checks prerequisites (Node.js, Docker, Supabase CLI)
• Creates .env.local file
• Installs dependencies
• Starts local Supabase
• Applies database migrations
• Generates TypeScript types
• Seeds database with remote data
• Verifies the complete setup
`);
    return;
  }

  const setup = new CompleteDevSetup(options);

  try {
    const success = await setup.run();
    process.exit(success ? 0 : 1);
  } catch (error) {
    log.error(`Setup failed: ${error.message}`);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { CompleteDevSetup };
