// Script to split the SQL file into individual queries for batch execution
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { templates } from "./prepare_templates_data.js";

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the SQL file
const sqlFilePath = path.join(__dirname, "insert_templates.sql");
const sqlContent = fs.readFileSync(sqlFilePath, "utf8");

// Split the SQL into individual statements
const sqlStatements = sqlContent
  .split(";\n\n")
  .map((stmt) => stmt.trim() + ";");

// Output each statement to a separate file
const batchDir = path.join(__dirname, "batch_inserts");
if (!fs.existsSync(batchDir)) {
  fs.mkdirSync(batchDir);
}

sqlStatements.forEach((stmt, index) => {
  // Skip empty statements
  if (stmt.trim() === ";") return;

  const batchFilePath = path.join(batchDir, `insert_${index + 1}.sql`);
  fs.writeFileSync(batchFilePath, stmt);
  console.log(`Saved statement ${index + 1} to ${batchFilePath}`);
});

// Create a summary file with execution commands
const summaryContent = `
====== Template Insertion Commands ======

Use these Supabase MCP commands to insert the templates:

Project ID: gvaimfxjrywshlnkxrbi
Organization ID: f3b76321-f5ae-4402-a795-5a500b9744ec (Sedaghat Laww - Super Admin)

${sqlStatements
  .map((_, index) => {
    return `Template ${index + 1}: Execute SQL in batch_inserts/insert_${
      index + 1
    }.sql`;
  })
  .join("\n")}

To check the results:
Execute SQL: SELECT id, title, category, is_template FROM agents WHERE is_template = TRUE AND category IN ('CPA/Accounting Firms', 'Financial Advisory', 'Insurance', 'Real Estate', 'Property Management', 'IT & Tech Agencies', 'Coaching/Consulting', 'Architecture & Design');
`;

const summaryFilePath = path.join(__dirname, "insertion_instructions.txt");
fs.writeFileSync(summaryFilePath, summaryContent);
console.log(`\nSaved insertion instructions to ${summaryFilePath}`);

console.log(
  `\nTotal templates to insert: ${
    sqlStatements.filter((stmt) => stmt.trim() !== ";").length
  }`
);
console.log(
  `Batch insertion files created. Use the instructions in insertion_instructions.txt to execute the insertions.`
);
