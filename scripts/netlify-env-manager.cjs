#!/usr/bin/env node

/**
 * Netlify Environment Variable Manager
 * Helps manage environment variables for the hubflo-agents project
 */

const { execSync } = require("child_process");

console.log("🌐 Netlify Environment Variable Manager");
console.log("=====================================\n");

const commands = {
  list: "List all environment variables",
  "list-prod": "List production environment variables",
  "list-dev": "List dev environment variables",
  "set-supabase-prod": "Set production Supabase environment variables",
  "set-supabase-local": "Set local development Supabase environment variables",
  verify: "Verify production environment configuration",
  status: "Show Netlify project status",
  help: "Show this help message",
};

function runCommand(cmd) {
  try {
    console.log(`Running: ${cmd}`);
    const result = execSync(cmd, { encoding: "utf8", stdio: "inherit" });
    return result;
  } catch (error) {
    console.error(`Error running command: ${cmd}`);
    console.error(error.message);
    return null;
  }
}

function showHelp() {
  console.log("Available commands:\n");
  Object.entries(commands).forEach(([cmd, desc]) => {
    console.log(`  ${cmd.padEnd(20)} - ${desc}`);
  });

  console.log("\nUsage:");
  console.log("  node scripts/netlify-env-manager.js [command]");
  console.log("\nExamples:");
  console.log("  node scripts/netlify-env-manager.js list");
  console.log("  node scripts/netlify-env-manager.js set-supabase-prod");
  console.log("\nManual Commands:");
  console.log(
    '  npx netlify env:set VITE_SUPABASE_URL "https://your-project.supabase.co"'
  );
  console.log('  npx netlify env:set VITE_SUPABASE_ANON_KEY "your-anon-key"');
}

const command = process.argv[2] || "help";

switch (command) {
  case "list":
    runCommand("npx netlify env:list");
    break;

  case "list-prod":
    runCommand("npx netlify env:list --context=production");
    break;

  case "list-dev":
    runCommand("npx netlify env:list --context=dev");
    break;

  case "set-supabase-prod":
    console.log("Setting production Supabase environment variables...\n");
    runCommand(
      'npx netlify env:set VITE_SUPABASE_URL "https://gvaimfxjrywshlnkxrbi.supabase.co" --context=production'
    );
    runCommand(
      'npx netlify env:set VITE_SUPABASE_ANON_KEY "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMxOTYzODksImV4cCI6MjA1ODc3MjM4OX0.FU12ibgIIk0uG3u3oXDFl43Rn4nuzV1xWEozT7CQcNg" --context=production'
    );
    console.log("✅ Production Supabase environment variables set!");
    break;

  case "set-supabase-local":
    console.log(
      "Setting local development Supabase environment variables...\n"
    );
    runCommand(
      'npx netlify env:set VITE_SUPABASE_URL "http://127.0.0.1:54321" --context=dev'
    );
    runCommand(
      'npx netlify env:set VITE_SUPABASE_ANON_KEY "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0" --context=dev'
    );
    console.log("✅ Local development Supabase environment variables set!");
    break;

  case "status":
    runCommand("npx netlify status");
    break;

  case "help":
  case "verify":
    console.log("🔍 Verifying environment configuration...\n");
    runCommand("npx netlify env:list --context=production");
    console.log("\n📋 Expected production values:");
    console.log(
      "  VITE_SUPABASE_URL: https://gvaimfxjrywshlnkxrbi.supabase.co"
    );
    console.log("  VITE_SUPABASE_ANON_KEY: [Should be production key]");
    break;

  default:
    showHelp();
    break;
}

console.log("\n🔗 Useful Netlify Commands:");
console.log("  npx netlify open           # Open project in Netlify dashboard");
console.log(
  "  npx netlify dev            # Run local development server with Netlify Functions"
);
console.log(
  "  npx netlify build          # Build project using Netlify build settings"
);
console.log("  npx netlify deploy         # Deploy to preview URL");
console.log("  npx netlify deploy --prod  # Deploy to production");
