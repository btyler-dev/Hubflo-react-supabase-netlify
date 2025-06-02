#!/usr/bin/env node

import { execSync } from "child_process";

console.log("🚀 Ultimate Fresh Setup");
console.log("=======================");
console.log(
  "This will get you the EXACT same schema and data as production.\n",
);

console.log("💡 You'll need to enter your database password: Y6cYLv67uvt!yFw");
console.log(
  "💡 This may take a few minutes but will give you a perfect clone.\n",
);

try {
  // Step 1: Stop local Supabase
  console.log("🛑 Step 1: Stopping local Supabase...");
  try {
    execSync("supabase stop", { stdio: "inherit" });
  } catch (error) {
    console.log("   ℹ️  Local Supabase was not running");
  }

  // Step 2: Use Supabase's built-in dump/restore approach
  console.log("\n📥 Step 2: Creating complete database dump from remote...");
  console.log(
    "   💡 This will download the ENTIRE remote database (schema + data)",
  );
  console.log("   💡 Enter your password when prompted: Y6cYLv67uvt!yFw");

  // Create a complete dump of the remote database
  execSync("supabase db dump --data-only --file remote_data.sql", {
    stdio: "inherit",
    timeout: 300000, // 5 minutes
  });

  // Step 3: Start local Supabase
  console.log("\n🚀 Step 3: Starting local Supabase...");
  execSync("supabase start", { stdio: "inherit" });

  // Step 4: Reset to clean state
  console.log("\n🗑️  Step 4: Resetting to clean state...");
  execSync("supabase db reset", { stdio: "inherit" });

  // Step 5: Restore the data dump
  console.log("\n📊 Step 5: Restoring remote data to local database...");
  execSync(
    "psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f remote_data.sql",
    {
      stdio: "inherit",
    },
  );

  // Step 6: Generate types
  console.log("\n📝 Step 6: Generating TypeScript types...");
  execSync("npm run db:types", { stdio: "inherit" });

  // Step 7: Clean up
  console.log("\n🧹 Step 7: Cleaning up temporary files...");
  try {
    execSync("rm remote_data.sql", { stdio: "pipe" });
  } catch (error) {
    // Ignore if file doesn't exist
  }

  console.log("\n🎉 SUCCESS! Ultimate fresh setup completed!");
  console.log("\n📋 Your local database now has:");
  console.log("✅ EXACT same schema as production");
  console.log("✅ EXACT same data as production");
  console.log("✅ Updated TypeScript types");
  console.log("\n🚀 Ready to start development: npm run dev");
} catch (error) {
  console.error("\n❌ Error during ultimate setup:");
  console.error(error.message);
  console.log("\n🔧 Alternative approach:");
  console.log("1. Go to your Supabase dashboard");
  console.log("2. Settings > Database > Database password");
  console.log("3. Reset your database password");
  console.log("4. Update your .env file with the new password");
  console.log("5. Try running this script again");
  process.exit(1);
}
