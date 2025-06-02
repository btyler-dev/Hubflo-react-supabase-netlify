#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const MIGRATIONS_DIR = "supabase/migrations";
const EXPECTED_FORMAT = /^\d{14}_[\w-]+\.sql$/;

console.log("🔍 Validating Supabase migrations...\n");

// Check if migrations directory exists
if (!fs.existsSync(MIGRATIONS_DIR)) {
  console.error("❌ Migrations directory not found:", MIGRATIONS_DIR);
  process.exit(1);
}

const files = fs
  .readdirSync(MIGRATIONS_DIR)
  .filter((file) => file.endsWith(".sql"))
  .sort();

let hasErrors = false;

// Check for duplicates
console.log("📋 Checking for duplicate timestamps...");
const timestamps = new Map();
const duplicates = [];

files.forEach((file) => {
  const timestamp = file.split("_")[0];
  if (timestamps.has(timestamp)) {
    duplicates.push({
      timestamp,
      files: [timestamps.get(timestamp), file],
    });
  }
  timestamps.set(timestamp, file);
});

if (duplicates.length > 0) {
  hasErrors = true;
  console.error("❌ Duplicate timestamps found:");
  duplicates.forEach((dup) => {
    console.error(`   Timestamp ${dup.timestamp}:`);
    dup.files.forEach((file) => console.error(`     - ${file}`));
  });
  console.error("");
}

// Check naming convention
console.log("📝 Checking naming conventions...");
const invalidNames = files.filter((file) => {
  // Skip .applied files for now but flag them
  if (file.endsWith(".applied")) {
    console.warn(`⚠️  File has .applied suffix: ${file}`);
    return false;
  }
  return !EXPECTED_FORMAT.test(file);
});

if (invalidNames.length > 0) {
  hasErrors = true;
  console.error("❌ Invalid naming convention:");
  console.error("   Expected format: YYYYMMDDHHMMSS_description.sql");
  invalidNames.forEach((file) => console.error(`     - ${file}`));
  console.error("");
}

// Check for potential conflicts
console.log("🔄 Checking for potential conflicts...");
const conflicts = [];
const baseNames = new Map();

files.forEach((file) => {
  const baseName = file.replace(/^\d{8,14}_/, "").replace(/\.sql$/, "");
  if (baseNames.has(baseName)) {
    conflicts.push({
      baseName,
      files: [baseNames.get(baseName), file],
    });
  }
  baseNames.set(baseName, file);
});

if (conflicts.length > 0) {
  hasErrors = true;
  console.error("❌ Potential conflicts found (same operation):");
  conflicts.forEach((conflict) => {
    console.error(`   Operation "${conflict.baseName}":`);
    conflict.files.forEach((file) => console.error(`     - ${file}`));
  });
  console.error("");
}

// Check file contents for common issues
console.log("📄 Checking file contents...");
const contentIssues = [];

files.forEach((file) => {
  const filePath = path.join(MIGRATIONS_DIR, file);
  const content = fs.readFileSync(filePath, "utf8");

  // Check for missing IF NOT EXISTS
  if (content.includes("CREATE TABLE ") && !content.includes("IF NOT EXISTS")) {
    contentIssues.push({
      file,
      issue: "CREATE TABLE without IF NOT EXISTS",
    });
  }

  // Check for missing comments
  if (!content.includes("--") && content.trim().length > 50) {
    contentIssues.push({
      file,
      issue: "Missing comments/documentation",
    });
  }
});

if (contentIssues.length > 0) {
  console.warn("⚠️  Content issues found:");
  contentIssues.forEach((issue) => {
    console.warn(`   ${issue.file}: ${issue.issue}`);
  });
  console.warn("");
}

// Summary
console.log("📊 Migration Summary:");
console.log(`   Total files: ${files.length}`);
console.log(`   Duplicates: ${duplicates.length}`);
console.log(`   Invalid names: ${invalidNames.length}`);
console.log(`   Conflicts: ${conflicts.length}`);
console.log(`   Content issues: ${contentIssues.length}`);

if (hasErrors) {
  console.error(
    "\n❌ Validation failed! Please fix the issues above before proceeding.",
  );
  process.exit(1);
} else {
  console.log("\n✅ All migrations validated successfully!");
  process.exit(0);
}
