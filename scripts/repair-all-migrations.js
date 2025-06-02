#!/usr/bin/env node

import { execSync } from "child_process";

console.log("🔧 Repairing all migration history...\n");

const migrationsToRepair = [
  "20250413102033",
  "20250413102040",
  "20250413120915",
  "20250413121505",
  "20250413144845",
  "20250413145203",
  "20250413201228",
  "20250501022632",
  "20250503091121",
  "20250503091153",
  "20250503092345",
  "20250503093423",
  "20250503094037",
  "20250503094234",
  "20250505055220",
  "20250507100401",
  "20250507111050",
  "20250507111056",
  "20250507115241",
  "20250511092602",
  "20250512102549",
  "20250512103405",
  "20250512103508",
  "20250513095731",
  "20250513103639",
  "20250513103750",
  "20250514033319",
  "20250514085500",
  "20250514090528",
  "20250517085452",
  "20250517094706",
  "20250520034610",
  "20250520035307",
  "20250521044522",
  "20250525111439",
];

console.log(
  `📋 Repairing ${migrationsToRepair.length} remaining migrations...`,
);
console.log(
  "💡 You'll be prompted for your database password for each migration.",
);
console.log("💡 Your password is: Y6cYLv67uvt!yFw\n");

let successCount = 0;
let failCount = 0;

for (const migration of migrationsToRepair) {
  try {
    console.log(`🔨 Repairing ${migration}...`);
    execSync(`supabase migration repair --status reverted ${migration}`, {
      stdio: "inherit",
      timeout: 30000,
    });
    successCount++;
    console.log(`✅ Successfully repaired ${migration}\n`);
  } catch (error) {
    failCount++;
    console.log(`❌ Failed to repair ${migration}\n`);
  }
}

console.log(`\n📊 Repair Summary:`);
console.log(`✅ Successfully repaired: ${successCount}`);
console.log(`❌ Failed to repair: ${failCount}`);

if (successCount > 0) {
  console.log("\n🎉 Migration history repair completed!");
  console.log("\n📋 Next steps:");
  console.log("1. Run: supabase migration list");
  console.log("2. Run: supabase db pull --schema public");
  console.log("3. Run: supabase db reset");
  console.log("4. Run: npm run db:seed");
} else {
  console.log(
    "\n❌ No migrations were repaired. Please check your database connection.",
  );
}
