#!/usr/bin/env node

const { execSync, spawn } = require("child_process");

function isSupabaseRunning() {
  try {
    // Check if Supabase containers are running
    const result = execSync(
      'docker ps --filter "name=supabase" --format "{{.Names}}"',
      {
        encoding: "utf8",
        stdio: "pipe",
      }
    );

    // Check if we have the main Supabase containers
    const containers = result
      .trim()
      .split("\n")
      .filter((name) => name);
    const requiredContainers = [
      "supabase_db_",
      "supabase_kong_",
      "supabase_rest_",
    ];

    return requiredContainers.some((required) =>
      containers.some((container) => container.includes(required))
    );
  } catch (error) {
    return false;
  }
}

function isSupabaseHealthy() {
  try {
    // Try to connect to the API endpoint
    execSync("curl -s http://127.0.0.1:54321/health >/dev/null 2>&1", {
      stdio: "pipe",
      timeout: 5000,
    });
    return true;
  } catch (error) {
    return false;
  }
}

async function startSupabase() {
  console.log("🚀 Starting Supabase local development...");

  return new Promise((resolve, reject) => {
    const supabaseProcess = spawn("supabase", ["start"], {
      stdio: "inherit",
    });

    supabaseProcess.on("close", (code) => {
      if (code === 0) {
        console.log("✅ Supabase started successfully!");
        resolve();
      } else {
        reject(new Error(`Supabase failed to start with code ${code}`));
      }
    });

    supabaseProcess.on("error", (error) => {
      reject(error);
    });
  });
}

async function ensureSupabaseRunning() {
  console.log("🔍 Checking Supabase status...");

  if (isSupabaseRunning() && isSupabaseHealthy()) {
    console.log("✅ Supabase is already running!");
    return;
  }

  if (isSupabaseRunning() && !isSupabaseHealthy()) {
    console.log(
      "⚠️  Supabase containers are running but not healthy, restarting..."
    );
    try {
      execSync("supabase stop", { stdio: "inherit" });
    } catch (error) {
      // Ignore errors on stop
    }
  }

  await startSupabase();

  // Wait a bit for services to be ready
  console.log("⏳ Waiting for services to be ready...");
  let retries = 30;
  while (retries > 0 && !isSupabaseHealthy()) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    retries--;
  }

  if (isSupabaseHealthy()) {
    console.log("🎉 Supabase is ready!");
  } else {
    throw new Error("Supabase failed to become healthy within 30 seconds");
  }
}

// If run directly (not imported)
if (require.main === module) {
  ensureSupabaseRunning()
    .then(() => {
      console.log("✅ Database check completed successfully");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Database check failed:", error.message);
      process.exit(1);
    });
}

module.exports = {
  ensureSupabaseRunning,
  isSupabaseRunning,
  isSupabaseHealthy,
};
