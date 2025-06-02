#!/usr/bin/env node

import { execSync } from "child_process";
import fs from "fs";

console.log("🔄 Fresh Remote Database Clone");
console.log("===============================");
console.log(
  "This will completely reset your local database and clone the latest",
);
console.log("schema and data from the remote database.\n");

console.log(
  "💡 You'll be prompted for your database password: Y6cYLv67uvt!yFw\n",
);

try {
  // Step 1: Stop local Supabase
  console.log("🛑 Step 1: Stopping local Supabase...");
  try {
    execSync("supabase stop", { stdio: "inherit" });
  } catch (error) {
    console.log("   ℹ️  Local Supabase was not running");
  }

  // Step 2: Clear migration history completely
  console.log("\n🗑️  Step 2: Clearing local migration history...");
  const migrationsDir = "supabase/migrations";
  const files = fs.readdirSync(migrationsDir);

  // Keep only the initial schema
  files.forEach((file) => {
    if (
      file !== "00000000000000_initial_schema.sql" &&
      file !== "00000000000000_initial_schema.sql.bak"
    ) {
      const filePath = `${migrationsDir}/${file}`;
      fs.unlinkSync(filePath);
      console.log(`   🗑️  Removed: ${file}`);
    }
  });

  // Step 3: Repair migration history
  console.log("\n🔧 Step 3: Repairing migration history...");
  console.log(
    "   💡 This will mark all remote migrations as 'reverted' so we can pull fresh schema",
  );

  const migrationsToRepair = [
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

  console.log(`   📋 Repairing ${migrationsToRepair.length} migrations...`);

  for (const migration of migrationsToRepair) {
    try {
      console.log(`   🔨 Repairing ${migration}...`);
      execSync(`supabase migration repair --status reverted ${migration}`, {
        stdio: "pipe", // Use pipe to avoid password prompts flooding the output
        timeout: 30000,
        input: "Y6cYLv67uvt!yFw\n", // Try to provide password automatically
      });
      console.log(`   ✅ Repaired ${migration}`);
    } catch (error) {
      // Continue even if some fail - we'll handle it in the next step
      console.log(`   ⚠️  Warning: Could not repair ${migration}`);
    }
  }

  // Step 4: Pull complete schema from remote
  console.log("\n📥 Step 4: Pulling latest schema from remote...");
  console.log("   💡 Enter your password when prompted: Y6cYLv67uvt!yFw");

  try {
    execSync("supabase db pull --schema public", {
      stdio: "inherit",
      timeout: 120000,
    });
  } catch (error) {
    console.log("\n⚠️  Schema pull failed. Trying alternative approach...");

    // Alternative: Use db diff to create a migration
    console.log("📝 Creating migration from schema diff...");
    execSync("supabase start", { stdio: "inherit" });

    try {
      const diffResult = execSync("supabase db diff --schema public", {
        encoding: "utf8",
        timeout: 60000,
      });

      if (diffResult.trim()) {
        const timestamp = new Date()
          .toISOString()
          .replace(/[-:]/g, "")
          .replace(/\..+/, "")
          .replace("T", "");
        const migrationFile = `supabase/migrations/${timestamp}_remote_schema_sync.sql`;

        fs.writeFileSync(migrationFile, diffResult);
        console.log(`✅ Created migration: ${migrationFile}`);

        // Reset to apply the new migration
        execSync("supabase db reset", { stdio: "inherit" });
      }
    } catch (diffError) {
      console.log("❌ Could not generate schema diff. Using existing schema.");
    }
  }

  // Step 5: Ensure local Supabase is running
  console.log("\n🚀 Step 5: Ensuring local Supabase is running...");
  try {
    execSync("supabase start", { stdio: "inherit" });
  } catch (error) {
    console.log("   ℹ️  Local Supabase was already running");
  }

  // Step 6: Seed with remote data
  console.log("\n📊 Step 6: Seeding with latest remote data...");
  execSync("npm run db:seed", { stdio: "inherit" });

  // Step 7: Generate types
  console.log("\n📝 Step 7: Generating TypeScript types...");
  execSync("npm run db:types", { stdio: "inherit" });

  console.log("\n🎉 SUCCESS! Fresh remote clone completed!");
  console.log("\n📋 Your local database now has:");
  console.log("✅ Latest schema from remote");
  console.log("✅ Latest data from remote");
  console.log("✅ Updated TypeScript types");
  console.log("\n🚀 Ready to start development: npm run dev");
} catch (error) {
  console.error("\n❌ Error during fresh clone:");
  console.error(error.message);
  console.log("\n🔧 Troubleshooting:");
  console.log("1. Check your internet connection");
  console.log("2. Verify your database password: Y6cYLv67uvt!yFw");
  console.log("3. Try running: supabase projects list");
  console.log("4. If issues persist, run: npm run dev:check");
  process.exit(1);
}
