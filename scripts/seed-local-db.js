#!/usr/bin/env node

/**
 * Seed Local Database Script
 *
 * This script copies data from your remote Supabase instance to your local instance.
 * It handles the most common tables and respects foreign key constraints.
 */

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, "../.env") });
dotenv.config({ path: join(__dirname, "../.env.local") });

// Remote Supabase client (production/staging)
const remoteSupabase = createClient(
  "https://gvaimfxjrywshlnkxrbi.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMxOTYzODksImV4cCI6MjA1ODc3MjM4OX0.FU12ibgIIk0uG3u3oXDFl43Rn4nuzV1xWEozT7CQcNg",
);

// Local Supabase client
const localSupabase = createClient(
  "http://127.0.0.1:54321",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0",
);

// Tables to seed in dependency order (parents before children)
const TABLES_TO_SEED = [
  "organizations",
  "users", // or profiles if you have a profiles table
  "agents",
  "conversations",
  "messages",
  "knowledge_bases",
  "knowledge_items",
  "agent_rules",
  "agent_skills",
  // Add other tables as needed
];

// Tables to skip (system tables, auth tables, etc.)
const SKIP_TABLES = [
  "auth.users",
  "auth.sessions",
  "auth.refresh_tokens",
  "storage.objects",
  "storage.buckets",
  "realtime.messages",
];

async function getTableData(supabase, tableName, limit = 1000) {
  console.log(`📥 Fetching data from ${tableName}...`);

  try {
    const { data, error, count } = await supabase
      .from(tableName)
      .select("*", { count: "exact" })
      .limit(limit);

    if (error) {
      console.error(`❌ Error fetching ${tableName}:`, error.message);
      return { data: [], count: 0 };
    }

    console.log(
      `✅ Fetched ${data?.length || 0} records from ${tableName} (total: ${count})`,
    );
    return { data: data || [], count: count || 0 };
  } catch (err) {
    console.error(`❌ Exception fetching ${tableName}:`, err.message);
    return { data: [], count: 0 };
  }
}

async function insertTableData(supabase, tableName, data) {
  if (!data || data.length === 0) {
    console.log(`⏭️  No data to insert for ${tableName}`);
    return true;
  }

  console.log(`📤 Inserting ${data.length} records into ${tableName}...`);

  try {
    // Insert in batches to avoid payload size limits
    const batchSize = 100;
    let successCount = 0;

    for (let i = 0; i < data.length; i += batchSize) {
      const batch = data.slice(i, i + batchSize);

      const { error } = await supabase.from(tableName).insert(batch);

      if (error) {
        console.error(
          `❌ Error inserting batch ${i}-${i + batch.length} into ${tableName}:`,
          error.message,
        );
        // Continue with next batch instead of failing completely
        continue;
      }

      successCount += batch.length;
      console.log(
        `✅ Inserted batch ${i + 1}-${Math.min(i + batchSize, data.length)} into ${tableName}`,
      );
    }

    console.log(
      `✅ Successfully inserted ${successCount}/${data.length} records into ${tableName}`,
    );
    return successCount === data.length;
  } catch (err) {
    console.error(`❌ Exception inserting into ${tableName}:`, err.message);
    return false;
  }
}

async function clearTable(supabase, tableName) {
  console.log(`🗑️  Clearing existing data from ${tableName}...`);

  try {
    const { error } = await supabase
      .from(tableName)
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000"); // Delete all records

    if (error) {
      console.error(`❌ Error clearing ${tableName}:`, error.message);
      return false;
    }

    console.log(`✅ Cleared ${tableName}`);
    return true;
  } catch (err) {
    console.error(`❌ Exception clearing ${tableName}:`, err.message);
    return false;
  }
}

async function getAvailableTables() {
  console.log("🔍 Discovering available tables...");

  try {
    // Get list of tables from remote database
    const { data, error } = await remoteSupabase.rpc("get_table_names");

    if (error) {
      console.log("ℹ️  Using predefined table list (RPC not available)");
      return TABLES_TO_SEED;
    }

    const availableTables = data
      .filter((table) => !SKIP_TABLES.includes(table))
      .filter((table) => !table.startsWith("auth."))
      .filter((table) => !table.startsWith("storage."))
      .filter((table) => !table.startsWith("realtime."));

    console.log(
      `✅ Found ${availableTables.length} tables to potentially seed`,
    );
    return availableTables;
  } catch (err) {
    console.log("ℹ️  Using predefined table list (discovery failed)");
    return TABLES_TO_SEED;
  }
}

async function seedDatabase(options = {}) {
  const {
    clearFirst = true,
    tables = null,
    limit = 1000,
    dryRun = false,
  } = options;

  console.log("🌱 Starting database seeding process...");
  console.log(`📊 Mode: ${dryRun ? "DRY RUN" : "LIVE"}`);
  console.log(`🗑️  Clear first: ${clearFirst}`);
  console.log(`📝 Record limit per table: ${limit}`);

  const tablesToSeed = tables || (await getAvailableTables());

  let totalRecords = 0;
  let successfulTables = 0;

  for (const tableName of tablesToSeed) {
    console.log(`\n📋 Processing table: ${tableName}`);

    // Fetch data from remote
    const { data, count } = await getTableData(
      remoteSupabase,
      tableName,
      limit,
    );

    if (data.length === 0) {
      console.log(`⏭️  Skipping ${tableName} (no data)`);
      continue;
    }

    if (dryRun) {
      console.log(
        `🔍 DRY RUN: Would seed ${data.length} records into ${tableName}`,
      );
      totalRecords += data.length;
      successfulTables++;
      continue;
    }

    // Clear existing data if requested
    if (clearFirst) {
      await clearTable(localSupabase, tableName);
    }

    // Insert new data
    const success = await insertTableData(localSupabase, tableName, data);

    if (success) {
      totalRecords += data.length;
      successfulTables++;
    }
  }

  console.log("\n🎉 Seeding process completed!");
  console.log(
    `✅ Successfully processed ${successfulTables}/${tablesToSeed.length} tables`,
  );
  console.log(
    `📊 Total records ${dryRun ? "would be" : ""} seeded: ${totalRecords}`,
  );

  if (!dryRun) {
    console.log("\n💡 Next steps:");
    console.log("1. Restart your local Supabase instance if needed");
    console.log("2. Check your local app to verify the data");
    console.log("3. Run `npm run dev` to start your application");
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const options = {};

  // Parse command line arguments
  if (args.includes("--no-clear")) {
    options.clearFirst = false;
  }

  if (args.includes("--dry-run")) {
    options.dryRun = true;
  }

  const limitIndex = args.indexOf("--limit");
  if (limitIndex !== -1 && args[limitIndex + 1]) {
    options.limit = parseInt(args[limitIndex + 1]);
  }

  const tablesIndex = args.indexOf("--tables");
  if (tablesIndex !== -1 && args[tablesIndex + 1]) {
    options.tables = args[tablesIndex + 1].split(",");
  }

  try {
    await seedDatabase(options);
  } catch (error) {
    console.error("💥 Seeding failed:", error.message);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { seedDatabase };
