// Script to generate SQL insert statements for agents table

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { templates } from "./prepare_templates_data.js";

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Function to escape single quotes in strings for SQL
function sqlEscape(str) {
  if (typeof str !== "string") return str;
  return str.replace(/'/g, "''");
}

// Generate SQL insert statements
function generateInsertSql(templates) {
  let sql = "";

  templates.forEach((template, index) => {
    const fields = [];
    const values = [];

    // Process each field in the template
    Object.entries(template).forEach(([key, value]) => {
      if (value === null || value === undefined) return;

      fields.push(key);

      if (typeof value === "string") {
        values.push(`'${sqlEscape(value)}'`);
      } else if (typeof value === "boolean") {
        values.push(value ? "TRUE" : "FALSE");
      } else if (Array.isArray(value)) {
        // Format array for SQL array
        const arrayStr = value.map((item) => `"${sqlEscape(item)}"`).join(",");
        values.push(`ARRAY[${arrayStr}]`);
      } else if (typeof value === "object") {
        // Convert object to JSON string for JSON fields
        values.push(`'${JSON.stringify(value)}'::jsonb`);
      } else {
        values.push(value);
      }
    });

    sql += `INSERT INTO agents (${fields.join(", ")}) VALUES (${values.join(
      ", "
    )});\n`;

    // Add separator between statements for readability
    if (index < templates.length - 1) {
      sql += "\n";
    }
  });

  return sql;
}

const insertSql = generateInsertSql(templates);

// Output SQL to file
const outputPath = path.join(__dirname, "insert_templates.sql");
fs.writeFileSync(outputPath, insertSql);

console.log(
  `SQL insert statements for ${templates.length} templates saved to ${outputPath}`
);

export { insertSql };
