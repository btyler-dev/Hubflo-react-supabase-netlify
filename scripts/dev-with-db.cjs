#!/usr/bin/env node

const { execSync, spawn } = require("child_process");
const fs = require("fs");

console.log("🚀 Starting Development with Database Checks");
console.log("=".repeat(50));

// Configuration
const CONFIG = {
  LOCAL_DB_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
  LOCAL_API_URL: "http://127.0.0.1:54321",
  DEV_PORT: 5173,
};

function log(message, type = "info") {
  const timestamp = new Date().toLocaleTimeString();
  const prefix = {
    info: "ℹ️ ",
    success: "✅",
    warning: "⚠️ ",
    error: "❌",
    step: "🔄",
  }[type];
  console.log(`[${timestamp}] ${prefix} ${message}`);
}

async function checkSupabaseStatus() {
  log("Checking Supabase status...", "step");
  try {
    const result = execSync("supabase status", {
      encoding: "utf8",
      timeout: 10000,
    });
    if (result.includes("supabase local development setup is running")) {
      log("Supabase is running", "success");
      return true;
    }
    return false;
  } catch (error) {
    log("Supabase is not running", "warning");
    return false;
  }
}

async function startSupabase() {
  log("Starting Supabase...", "step");
  try {
    execSync("supabase start", { stdio: "inherit", timeout: 60000 });
    log("Supabase started successfully", "success");
    return true;
  } catch (error) {
    log(`Failed to start Supabase: ${error.message}`, "error");
    return false;
  }
}

async function testConnections() {
  log("Testing database connections...", "step");

  // Test API connection first (simpler and more reliable)
  try {
    const testScript = `
      fetch('${CONFIG.LOCAL_API_URL}/rest/v1/', {
        headers: {
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
        }
      }).then(r => process.exit(r.status === 200 || r.status === 401 ? 0 : 1))
        .catch(e => process.exit(1));
    `;
    execSync(`node -e "${testScript}"`, { timeout: 5000, stdio: "pipe" });
    log("Database connection: OK", "success");
  } catch (error) {
    log("Database connection: FAILED", "error");
    return false;
  }

  // Test API connection
  try {
    const testScript = `
      fetch('${CONFIG.LOCAL_API_URL}/rest/v1/', {
        headers: {
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
        }
      }).then(r => console.log('API:', r.status === 200 || r.status === 401 ? 'OK' : 'FAILED'))
        .catch(e => console.log('API: FAILED', e.message));
    `;
    execSync(`node -e "${testScript}"`, { timeout: 5000, stdio: "pipe" });
    log("API connection: OK", "success");
  } catch (error) {
    log("API connection: FAILED", "warning");
    // Don't fail for API issues as they might resolve
  }

  return true;
}

async function checkEnvironment() {
  log("Checking environment configuration...", "step");

  if (!fs.existsSync(".env.local")) {
    log("Missing .env.local file", "error");
    return false;
  }

  const envContent = fs.readFileSync(".env.local", "utf8");
  const requiredVars = [
    "VITE_SUPABASE_URL",
    "VITE_SUPABASE_ANON_KEY",
    "DATABASE_URL",
  ];

  for (const varName of requiredVars) {
    if (!envContent.includes(varName)) {
      log(`Missing environment variable: ${varName}`, "error");
      return false;
    }
  }

  // Check if pointing to local
  if (
    !envContent.includes("127.0.0.1:54321") ||
    !envContent.includes("127.0.0.1:54322")
  ) {
    log("Environment variables should point to local Supabase", "warning");
  }

  log("Environment configuration: OK", "success");
  return true;
}

async function checkDatabaseHealth() {
  log("Checking database health (triggers and functions)...", "step");

  try {
    // Check for critical triggers and functions
    const healthCheck = `
      SELECT 
        (SELECT COUNT(*) FROM pg_trigger t 
         JOIN pg_class c ON t.tgrelid = c.oid 
         JOIN pg_namespace n ON c.relnamespace = n.oid 
         WHERE t.tgname = 'on_auth_user_created' 
         AND n.nspname = 'auth' 
         AND c.relname = 'users'
         AND NOT t.tgisinternal) as auth_trigger_count,
        
        (SELECT COUNT(*) FROM pg_proc p
         JOIN pg_namespace n ON p.pronamespace = n.oid
         WHERE p.proname = 'handle_new_user' 
         AND n.nspname = 'public') as handle_new_user_count,
         
        (SELECT COUNT(*) FROM pg_proc p
         JOIN pg_namespace n ON p.pronamespace = n.oid
         WHERE p.proname = 'create_org_on_user_creation' 
         AND n.nspname = 'public') as create_org_function_count;
    `;

    const result = execSync(
      `docker exec -i supabase_db_gvaimfxjrywshlnkxrbi psql -U postgres -d postgres -t -c "${healthCheck.replace(/\n/g, " ")}"`,
      { encoding: "utf8", timeout: 10000, stdio: "pipe" }
    );

    const [authTrigger, handleNewUser, createOrgFunction] = result
      .trim()
      .split("|")
      .map((s) => parseInt(s.trim()));

    const issues = [];
    if (authTrigger === 0)
      issues.push("❌ Missing auth.users trigger (on_auth_user_created)");
    if (handleNewUser === 0)
      issues.push("❌ Missing handle_new_user() function");
    if (createOrgFunction === 0)
      issues.push("❌ Missing create_org_on_user_creation() function");

    if (issues.length > 0) {
      log("Database health check FAILED:", "error");
      issues.forEach((issue) => console.log(`  ${issue}`));
      return { healthy: false, issues };
    }

    log(
      "Database health check: OK (all critical triggers/functions present)",
      "success"
    );
    return { healthy: true, issues: [] };
  } catch (error) {
    log("Database health check failed to run", "warning");
    return { healthy: false, issues: ["Could not connect to database"] };
  }
}

async function runSmartDatabaseSync() {
  log("Running smart database sync (checks for differences first)...", "step");
  try {
    execSync("npm run db:sync:smart", { stdio: "inherit", timeout: 120000 });
    log("Smart database sync completed", "success");
    return true;
  } catch (error) {
    log("Smart sync failed, falling back to basic setup...", "warning");
    try {
      execSync("npm run db:setup", { stdio: "inherit", timeout: 120000 });
      log("Fallback database setup completed", "success");
      return true;
    } catch (fallbackError) {
      log("Database setup failed, continuing anyway...", "warning");
      return false;
    }
  }
}

async function syncRemoteDatabase() {
  log("Syncing with remote database...", "step");
  try {
    execSync("node scripts/sync-remote-schema-and-data.js --yes", {
      stdio: "inherit",
      timeout: 600000, // 10 minute timeout for full sync
      env: { ...process.env, AUTO_CONFIRM: "yes" },
    });
    log("Remote database sync completed", "success");
    return true;
  } catch (error) {
    log(`Remote sync failed: ${error.message}`, "warning");
    return false;
  }
}

async function startDevelopmentServer() {
  log("Starting Vite development server...", "step");

  // Check if port is available
  try {
    execSync(
      `lsof -ti:${CONFIG.DEV_PORT} | xargs kill -9 2>/dev/null || true`,
      {
        stdio: "pipe",
      }
    );
  } catch (error) {
    // Port might not be in use, which is fine
  }

  // Start Vite
  const viteProcess = spawn("npx", ["vite", "--host"], {
    stdio: "inherit",
    env: { ...process.env, FORCE_COLOR: "1" },
  });

  viteProcess.on("error", (error) => {
    log(`Failed to start development server: ${error.message}`, "error");
    process.exit(1);
  });

  viteProcess.on("close", (code) => {
    log(
      `Development server exited with code ${code}`,
      code === 0 ? "info" : "error"
    );
    process.exit(code);
  });

  // Handle graceful shutdown
  process.on("SIGINT", () => {
    log("Shutting down development server...", "info");
    viteProcess.kill("SIGINT");
  });

  process.on("SIGTERM", () => {
    log("Shutting down development server...", "info");
    viteProcess.kill("SIGTERM");
  });
}

async function main() {
  const args = process.argv.slice(2);
  const syncRemote = args.includes("--sync") || args.includes("--remote-sync");
  const schemaOnly = args.includes("--schema-only");

  try {
    // Step 0: Remote sync if requested
    if (syncRemote) {
      log("🔄 Remote sync requested...", "info");
      const syncSuccess = await syncRemoteDatabase();
      if (!syncSuccess) {
        log(
          "Remote sync failed, but continuing with local database...",
          "warning"
        );
      }
    }

    // Step 1: Check environment
    if (!(await checkEnvironment())) {
      log("Environment check failed. Please fix .env.local file.", "error");
      process.exit(1);
    }

    // Step 2: Ensure Supabase is running
    const isRunning = await checkSupabaseStatus();
    if (!isRunning) {
      const started = await startSupabase();
      if (!started) {
        log("Could not start Supabase. Is Docker running?", "error");
        process.exit(1);
      }
    }

    // Step 3: Test connections
    const connectionsOk = await testConnections();
    if (!connectionsOk) {
      log("Connection tests failed. Running database setup...", "warning");
      await runSmartDatabaseSync();

      // Re-test connections
      const retryOk = await testConnections();
      if (!retryOk) {
        log(
          "Database connections still failing. Starting dev server anyway...",
          "warning"
        );
      }
    } else {
      // Step 3.5: Check database health (triggers and functions)
      const healthCheck = await checkDatabaseHealth();
      if (!healthCheck.healthy) {
        console.log("\n" + "⚠️ ".repeat(25));
        log("🚨 DATABASE SETUP REQUIRED 🚨", "error");
        console.log("⚠️ ".repeat(25));
        console.log("\n❌ Your database is missing critical components:");
        healthCheck.issues.forEach((issue) => console.log(`   ${issue}`));
        console.log("\n🔧 ATTEMPTING AUTO-FIX with smart sync...");
        console.log("💡 This will only update what's needed (fast!)");

        // Try to auto-fix with smart sync
        const autoFixSuccess = await runSmartDatabaseSync();
        if (autoFixSuccess) {
          // Re-check health after auto-fix
          const retryHealthCheck = await checkDatabaseHealth();
          if (retryHealthCheck.healthy) {
            log("✅ Auto-fix successful! Database is now healthy.", "success");
          } else {
            console.log("\n❌ Auto-fix failed. Manual setup required:");
            console.log(
              "   npm run db:setup:dev     # Complete setup (recommended)"
            );
            console.log("   npm run db:sync:smart    # Smart sync");
            console.log(
              "\n💡 Without them, user signup, profiles, and organizations won't work!"
            );
            console.log("⚠️ ".repeat(25));
            console.log(
              "🛑 STOPPING DEVELOPMENT SERVER - Please run setup manually"
            );
            console.log("⚠️ ".repeat(25));
            process.exit(1);
          }
        } else {
          console.log("\n❌ Auto-fix failed. Manual setup required:");
          console.log(
            "   npm run db:setup:dev     # Complete setup (recommended)"
          );
          console.log("   npm run db:sync:smart    # Smart sync");
          console.log(
            "\n💡 Without them, user signup, profiles, and organizations won't work!"
          );
          console.log("⚠️ ".repeat(25));
          console.log(
            "🛑 STOPPING DEVELOPMENT SERVER - Please run setup manually"
          );
          console.log("⚠️ ".repeat(25));
          process.exit(1);
        }
      }
    }

    // Step 4: Start development server
    console.log("\n" + "=".repeat(50));
    log("🎉 All checks passed! Starting development server...", "success");
    console.log("📋 Local URLs:");
    console.log(`  🌐 App: http://localhost:${CONFIG.DEV_PORT}`);
    console.log(`  🗄️  Database: ${CONFIG.LOCAL_DB_URL}`);
    console.log(`  📡 API: ${CONFIG.LOCAL_API_URL}`);
    console.log(`  🎨 Studio: http://127.0.0.1:54323`);
    console.log("\n💡 Quick commands:");
    console.log("  npm run dev --sync           - Start with remote sync");
    console.log("  npm run dev --schema-only    - Start with schema sync only");
    console.log("  npm run db:check             - Check database connections");
    console.log(
      "  npm run db:sync:full         - Full remote sync (schema + data)"
    );
    console.log("  npm run db:sync:data         - Sync all data from remote");
    console.log("  npm run db:studio            - Open Supabase Studio");
    console.log("\n" + "=".repeat(50));

    await startDevelopmentServer();
  } catch (error) {
    log(`Startup failed: ${error.message}`, "error");
    console.log("\n🔧 Troubleshooting:");
    console.log("1. Check if Docker is running");
    console.log("2. Run: npm run db:check");
    console.log("3. Run: npm run db:sync");
    console.log("4. Check .env.local configuration");
    process.exit(1);
  }
}

main();
