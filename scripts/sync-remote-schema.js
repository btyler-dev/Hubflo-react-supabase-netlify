#!/usr/bin/env node

import { execSync } from "child_process";
import fs from "fs";

console.log("🔄 Syncing remote database schema to local...\n");

console.log(
  "💡 You will be prompted to enter your database password for each command.",
);
console.log("💡 Your database password is: Y6cYLv67uvt!yFw");
console.log("💡 Copy and paste it when prompted.\n");

console.log("📊 Step 1: Checking current migration status...");
try {
  const statusResult = execSync("supabase migration list", {
    stdio: "inherit",
    timeout: 30000,
  });
} catch (error) {
  console.log(`❌ Error checking status: ${error.message}`);
}

console.log("\n📥 Step 2: Pulling complete schema from remote...");
try {
  execSync("supabase db pull --schema public", {
    stdio: "inherit",
    timeout: 60000,
  });
  console.log("✅ Schema pulled successfully!");
} catch (error) {
  console.log(`❌ Failed to pull schema: ${error.message}`);

  // Try alternative approach: generate diff
  console.log("\n🔄 Alternative: Generating schema diff...");
  try {
    const diffResult = execSync("supabase db diff --schema public", {
      encoding: "utf8",
      timeout: 60000,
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
      console.log(`✅ Schema diff saved to: ${migrationFile}`);

      // Apply the migration
      console.log("\n🚀 Applying new migration...");
      execSync("supabase db reset", { stdio: "inherit" });
      console.log("✅ Migration applied!");
    } else {
      console.log("ℹ️  No schema differences found");
    }
  } catch (diffError) {
    console.log(`❌ Failed to generate diff: ${diffError.message}`);
  }
}

console.log("\n📊 Step 3: Checking final migration status...");
try {
  execSync("supabase migration list", {
    stdio: "inherit",
    timeout: 30000,
  });
} catch (error) {
  console.log(`❌ Could not check final status: ${error.message}`);
}

console.log("\n✨ Schema sync completed!");
console.log("\n📋 Next steps:");
console.log("1. Run: npm run dev:check");
console.log("2. If successful, run: npm run db:seed");
console.log("3. Start development: npm run dev");
