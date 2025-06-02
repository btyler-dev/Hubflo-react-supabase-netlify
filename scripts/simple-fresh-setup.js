#!/usr/bin/env node

import { execSync } from "child_process";

console.log("🚀 Simple Fresh Setup");
console.log("=====================");
console.log("This will start local Supabase and seed with remote data.\n");

try {
  // Step 1: Stop and start fresh
  console.log("🔄 Step 1: Restarting local Supabase...");
  try {
    execSync("supabase stop", { stdio: "inherit" });
  } catch (error) {
    console.log("   ℹ️  Local Supabase was not running");
  }

  execSync("supabase start", { stdio: "inherit" });

  // Step 2: Reset database to clean state
  console.log("\n🗑️  Step 2: Resetting database to clean state...");
  execSync("supabase db reset", { stdio: "inherit" });

  // Step 3: Seed with remote data
  console.log("\n📊 Step 3: Seeding with remote data...");
  console.log("💡 This will fetch the latest data from your remote database");
  execSync("npm run db:seed", { stdio: "inherit" });

  // Step 4: Generate types
  console.log("\n📝 Step 4: Generating TypeScript types...");
  execSync("npm run db:types", { stdio: "inherit" });

  console.log("\n🎉 SUCCESS! Setup completed!");
  console.log("\n📋 Your local database now has:");
  console.log("✅ Clean local schema");
  console.log("✅ Latest data from remote");
  console.log("✅ Updated TypeScript types");
  console.log("\n🚀 Ready to start development: npm run dev");
} catch (error) {
  console.error("\n❌ Error during setup:");
  console.error(error.message);
  console.log("\n🔧 Try running individual commands:");
  console.log("1. npm run db:start");
  console.log("2. npm run db:reset");
  console.log("3. npm run db:seed");
  console.log("4. npm run db:types");
  process.exit(1);
}
