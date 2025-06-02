#!/usr/bin/env node

import { execSync } from "child_process";
import fs from "fs";
import path from "path";

console.log("🔧 Fixing migration sync issues...\n");

// List of migrations to repair (from the error output)
const migrationsToRepair = [
  "20250413101609",
  "20250413102033",
  "20250413102040",
  "20250413120915",
  "20250413121505",
  "20250413144845",
  "20250413145203",
  "20250413201228",
  "20250501022632",
  "20250503091121",
  "20250503091153",
  "20250503092345",
  "20250503093423",
  "20250503094037",
  "20250503094234",
  "20250505055220",
  "20250507100401",
  "20250507111050",
  "20250507111056",
  "20250507115241",
  "20250511092602",
  "20250512102549",
  "20250512103405",
  "20250512103508",
  "20250513095731",
  "20250513103639",
  "20250513103750",
  "20250514033319",
  "20250514085500",
  "20250514090528",
  "20250517085452",
  "20250517094706",
  "20250520034610",
  "20250520035307",
  "20250521044522",
  "20250525111439",
];

console.log(`📋 Found ${migrationsToRepair.length} migrations to repair`);

// Step 1: Repair migration history
console.log("\n🔨 Step 1: Repairing migration history...");
for (const migration of migrationsToRepair) {
  try {
    console.log(`   Repairing ${migration}...`);
    execSync(`supabase migration repair --status reverted ${migration}`, {
      stdio: "pipe",
      timeout: 30000,
    });
  } catch (error) {
    console.log(
      `   ⚠️  Warning: Could not repair ${migration} - ${error.message}`,
    );
  }
}

// Step 2: Mark initial schema as applied
console.log("\n📝 Step 2: Marking initial schema as applied...");
try {
  execSync("supabase migration repair --status applied 00000000000000", {
    stdio: "pipe",
    timeout: 30000,
  });
  console.log("   ✅ Initial schema marked as applied");
} catch (error) {
  console.log(
    `   ⚠️  Warning: Could not mark initial schema - ${error.message}`,
  );
}

// Step 3: Try to pull schema
console.log("\n📥 Step 3: Pulling complete schema from remote...");
try {
  const result = execSync("supabase db pull --schema public", {
    stdio: "pipe",
    timeout: 60000,
    encoding: "utf8",
  });
  console.log("   ✅ Schema pulled successfully!");
  console.log(result);
} catch (error) {
  console.log(`   ❌ Failed to pull schema: ${error.message}`);

  // Alternative: Generate schema diff
  console.log("\n🔄 Alternative: Generating schema diff...");
  try {
    const diffResult = execSync("supabase db diff --schema public", {
      stdio: "pipe",
      timeout: 60000,
      encoding: "utf8",
    });

    if (diffResult.trim()) {
      // Save diff to a new migration file
      const timestamp = new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\..+/, "")
        .replace("T", "");
      const migrationFile = `supabase/migrations/${timestamp}_sync_remote_schema.sql`;

      fs.writeFileSync(migrationFile, diffResult);
      console.log(`   ✅ Schema diff saved to: ${migrationFile}`);

      // Apply the migration
      console.log("\n🚀 Applying new migration...");
      execSync("supabase db reset", { stdio: "inherit" });
      console.log("   ✅ Migration applied!");
    } else {
      console.log("   ℹ️  No schema differences found");
    }
  } catch (diffError) {
    console.log(`   ❌ Failed to generate diff: ${diffError.message}`);
  }
}

// Step 4: Check final status
console.log("\n📊 Step 4: Checking final migration status...");
try {
  const statusResult = execSync("supabase migration list", {
    stdio: "pipe",
    encoding: "utf8",
    timeout: 30000,
  });
  console.log(statusResult);
} catch (error) {
  console.log(`   ❌ Could not check status: ${error.message}`);
}

console.log("\n✨ Migration sync process completed!");
console.log("\n📋 Next steps:");
console.log("1. Run: npm run dev:check");
console.log("2. If successful, run: npm run db:seed");
console.log("3. Start development: npm run dev");
