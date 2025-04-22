#!/usr/bin/env node

/**
 * Script to update the Created and Last Updated dates in memory files to today's date
 * Usage: node scripts/update-memory-dates.js [filename]
 * If filename is provided, only that file will be updated
 * Otherwise, all files in the .cursor/memory directory will be updated
 */

import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

// Get the current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.join(__dirname, "..");

// Get the memory directory path
const MEMORY_DIR = path.join(PROJECT_ROOT, ".cursor", "memory");

// Get today's date in YYYY-MM-DD format
function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Update the dates in a file
async function updateFileDates(filePath) {
  try {
    const fileContent = await fs.readFile(filePath, "utf8");
    const todayDate = getTodayDate();
    let updatedContent = fileContent;
    let hasChanges = false;

    // Check for "Created:" or "**Created:**" date formats
    const createdDateRegex =
      /(\*\*Created:\*\*|\bCreated:\b) (\d{4}-\d{2}-\d{2}|\d{4}\/\d{2}\/\d{2}|\w+ \d{1,2}, \d{4})/;
    const createdMatch = fileContent.match(createdDateRegex);

    if (createdMatch) {
      updatedContent = updatedContent.replace(
        createdMatch[0],
        `${createdMatch[1]} ${todayDate}`
      );
      hasChanges = true;
    }

    // Check for "Last Updated:" or "**Last Updated:**" date formats
    const updatedDateRegex =
      /(\*\*Last Updated:\*\*|\bLast Updated:\b) (\d{4}-\d{2}-\d{2}|\d{4}\/\d{2}\/\d{2}|\w+ \d{1,2}, \d{4})/;
    const updatedMatch = fileContent.match(updatedDateRegex);

    if (updatedMatch) {
      updatedContent = updatedContent.replace(
        updatedMatch[0],
        `${updatedMatch[1]} ${todayDate}`
      );
      hasChanges = true;
    }

    // Check for "Date:" format (e.g., ## Date: 2023-11-04)
    const dateLineRegex =
      /^(#+\s*Date:) (\d{4}-\d{2}-\d{2}|\d{4}\/\d{2}\/\d{2}|\w+ \d{1,2}, \d{4})/m;
    const dateLineMatch = fileContent.match(dateLineRegex);

    if (dateLineMatch) {
      updatedContent = updatedContent.replace(
        dateLineMatch[0],
        `${dateLineMatch[1]} ${todayDate}`
      );
      hasChanges = true;
    }

    // Check if we need to add date fields if they don't exist
    if (
      !createdMatch &&
      !updatedMatch &&
      !dateLineMatch &&
      fileContent.startsWith("# ")
    ) {
      // Add date fields after the title for markdown files
      const lines = updatedContent.split("\n");
      const titleLine = lines[0];
      lines.splice(
        1,
        0,
        "",
        `**Created:** ${todayDate}`,
        `**Last Updated:** ${todayDate}`,
        ""
      );
      updatedContent = lines.join("\n");
      hasChanges = true;
    }

    // Only write to file if changes were made
    if (hasChanges) {
      await fs.writeFile(filePath, updatedContent, "utf8");
      console.log(
        `✅ Updated dates in ${path.basename(filePath)} to ${todayDate}`
      );
    } else {
      console.log(`⏭️ No date updates needed for ${path.basename(filePath)}`);
    }

    return hasChanges;
  } catch (error) {
    console.error(`❌ Error updating ${filePath}:`, error.message);
    return false;
  }
}

// Main function
async function main() {
  try {
    // Check if the memory directory exists
    try {
      await fs.stat(MEMORY_DIR);
    } catch (error) {
      console.error(`❌ Memory directory not found: ${MEMORY_DIR}`);
      console.log(
        "Make sure you run this script from the project root directory."
      );
      process.exit(1);
    }

    // Check if a specific file was provided
    const specificFile = process.argv[2];

    if (specificFile) {
      // Update only the specified file
      const filePath = path.join(MEMORY_DIR, specificFile);

      try {
        await fs.stat(filePath);
      } catch (error) {
        console.error(`❌ File not found: ${filePath}`);
        process.exit(1);
      }

      await updateFileDates(filePath);
    } else {
      // Update all files in the memory directory
      const files = await fs.readdir(MEMORY_DIR);
      const mdFiles = files.filter((file) => file.endsWith(".md"));

      if (mdFiles.length === 0) {
        console.log("⚠️ No markdown files found in the memory directory.");
        process.exit(0);
      }

      console.log(`Found ${mdFiles.length} memory files to process...`);

      const results = await Promise.all(
        mdFiles.map((file) => updateFileDates(path.join(MEMORY_DIR, file)))
      );

      const updatedCount = results.filter(Boolean).length;
      console.log(
        `\n✨ Update complete. Processed ${updatedCount} of ${mdFiles.length} files.`
      );
    }
  } catch (error) {
    console.error("❌ An error occurred:", error.message);
    process.exit(1);
  }
}

// Run the script
main();
