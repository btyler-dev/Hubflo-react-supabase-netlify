#!/usr/bin/env node

/**
 * Sync Environment Variables from Netlify to Local .env
 * This script pulls environment variables from Netlify production and updates the local .env file
 */

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

console.log("🔄 Syncing Environment Variables from Netlify to Local");
console.log("======================================================\n");

const ENV_FILE = ".env";
const ENV_BACKUP = ".env.backup";

function runCommand(cmd) {
  try {
    const result = execSync(cmd, { encoding: "utf8" });
    return result;
  } catch (error) {
    console.error(`❌ Error running command: ${cmd}`);
    console.error(error.message);
    return null;
  }
}

function parseEnvFile(content) {
  const envVars = {};
  const lines = content.split("\n");

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const [key, ...valueParts] = trimmed.split("=");
      if (key && valueParts.length > 0) {
        let value = valueParts.join("=");
        // Remove quotes if present
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        envVars[key] = value;
      }
    }
  }

  return envVars;
}

function formatEnvFile(envVars) {
  const lines = [];

  // Production environment variables first
  lines.push("# Production Environment Variables (synced from Netlify)");
  const prodVars = [
    "VITE_SUPABASE_URL",
    "VITE_SUPABASE_ANON_KEY",
    "VITE_RESEND_API_KEY",
  ];
  for (const key of prodVars) {
    if (envVars[key]) {
      lines.push(`${key}="${envVars[key]}"`);
    }
  }

  lines.push("");
  lines.push("# Stripe Configuration");
  const stripeVars = ["VITE_STRIPE_SECRET_KEY", "VITE_STRIPE_WEBHOOK_SECRET"];
  for (const key of stripeVars) {
    if (envVars[key]) {
      lines.push(`${key}="${envVars[key]}"`);
    }
  }

  lines.push("");
  lines.push("# Google OAuth Configuration");
  const googleVars = ["GOOGLE_CLIENT_ID", "GOOGLE_SECRET"];
  for (const key of googleVars) {
    if (envVars[key]) {
      lines.push(`${key}="${envVars[key]}"`);
    }
  }

  lines.push("");
  lines.push("# Supabase Database Password (for remote operations)");
  if (envVars["SUPABASE_DB_PASSWORD"]) {
    lines.push(`SUPABASE_DB_PASSWORD="${envVars["SUPABASE_DB_PASSWORD"]}"`);
  }

  return lines.join("\n") + "\n";
}

async function main() {
  try {
    // Step 1: Get environment variables from Netlify
    console.log("📡 Fetching environment variables from Netlify...");
    const netlifyEnvJson = runCommand(
      "npx netlify env:list --context=production --json"
    );

    if (!netlifyEnvJson) {
      console.error("❌ Failed to fetch environment variables from Netlify");
      process.exit(1);
    }

    const netlifyEnvs = JSON.parse(netlifyEnvJson.trim());
    console.log(
      `✅ Found ${Object.keys(netlifyEnvs).length} environment variables in Netlify`
    );

    // Step 2: Read current .env file
    let currentEnvs = {};
    if (fs.existsSync(ENV_FILE)) {
      console.log("📖 Reading current .env file...");
      const currentContent = fs.readFileSync(ENV_FILE, "utf8");
      currentEnvs = parseEnvFile(currentContent);

      // Create backup
      fs.writeFileSync(ENV_BACKUP, currentContent);
      console.log(`💾 Created backup at ${ENV_BACKUP}`);
    }

    // Step 3: Merge environment variables (Netlify takes precedence)
    console.log("🔄 Merging environment variables...");
    const mergedEnvs = { ...currentEnvs };

    // Override with Netlify values (except NODE_ENV and NODE_VERSION which are build-specific)
    const skipKeys = ["NODE_ENV", "NODE_VERSION"];
    let updatedCount = 0;
    let newCount = 0;

    for (const [key, value] of Object.entries(netlifyEnvs)) {
      if (skipKeys.includes(key)) {
        console.log(`⏭️  Skipping ${key} (build-specific)`);
        continue;
      }

      if (currentEnvs[key]) {
        if (currentEnvs[key] !== value) {
          console.log(`🔄 Updating ${key}`);
          updatedCount++;
        } else {
          console.log(`✅ ${key} already up to date`);
        }
      } else {
        console.log(`➕ Adding new variable ${key}`);
        newCount++;
      }

      mergedEnvs[key] = value;
    }

    // Step 4: Write new .env file
    console.log("\n💾 Writing updated .env file...");
    const newContent = formatEnvFile(mergedEnvs);
    fs.writeFileSync(ENV_FILE, newContent);

    // Step 5: Summary
    console.log("\n📊 Sync Summary:");
    console.log(`   • New variables added: ${newCount}`);
    console.log(`   • Variables updated: ${updatedCount}`);
    console.log(`   • Total variables: ${Object.keys(mergedEnvs).length}`);
    console.log(`   • Backup saved to: ${ENV_BACKUP}`);

    console.log("\n✅ Environment variables successfully synced from Netlify!");
    console.log("\n📋 Current variables in .env:");

    // Show current variables (masked)
    for (const [key, value] of Object.entries(mergedEnvs)) {
      const maskedValue =
        value.length > 10
          ? `${value.substring(0, 8)}...${value.substring(value.length - 4)}`
          : "*".repeat(value.length);
      console.log(`   ${key} = ${maskedValue}`);
    }
  } catch (error) {
    console.error("❌ Error during sync:", error.message);
    process.exit(1);
  }
}

main();
