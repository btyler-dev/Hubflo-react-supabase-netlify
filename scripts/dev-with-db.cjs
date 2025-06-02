#!/usr/bin/env node

const { spawn } = require("child_process");
const { ensureSupabaseRunning } = require("./check-db.cjs");

async function startDevelopment() {
  try {
    // Ensure Supabase is running
    await ensureSupabaseRunning();

    console.log("🎯 Starting Vite development server...");

    // Start the Vite dev server
    const viteProcess = spawn("npm", ["run", "dev:vite"], {
      stdio: "inherit",
      shell: true,
    });

    // Handle process termination
    process.on("SIGINT", () => {
      console.log("\n🛑 Shutting down development server...");
      viteProcess.kill("SIGINT");
      process.exit(0);
    });

    process.on("SIGTERM", () => {
      viteProcess.kill("SIGTERM");
      process.exit(0);
    });

    viteProcess.on("close", (code) => {
      console.log(`\n📁 Development server closed with code ${code}`);
      process.exit(code);
    });

    viteProcess.on("error", (error) => {
      console.error("❌ Failed to start development server:", error.message);
      process.exit(1);
    });
  } catch (error) {
    console.error("❌ Failed to start development environment:", error.message);
    console.log("\n💡 You can try:");
    console.log("   - supabase stop && supabase start");
    console.log("   - npm run db:setup");
    console.log("   - Check if Docker is running");
    process.exit(1);
  }
}

startDevelopment();
