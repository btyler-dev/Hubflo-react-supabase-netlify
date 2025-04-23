// Wrapper script for template preparation and insertion

import { exec } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { templates } from "./prepare_templates_data.js";
import { insertSql } from "./generate_insert_sql.js";

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log("Starting template extraction and SQL generation process...");

// Output summary
const sqlPath = path.join(__dirname, "insert_templates.sql");

console.log(`
=== Summary ===
- ${templates.length} templates prepared for insertion
- SQL insert statements generated at ${sqlPath}

=== Next Steps ===
To insert the templates into the Supabase database:

1. Use the Supabase MCP execute_sql function with the generated SQL
2. Project ID: gvaimfxjrywshlnkxrbi 
3. Organization ID: f3b76321-f5ae-4402-a795-5a500b9744ec (Sedaghat Laww - Super Admin)

The SQL file has been prepared with the template data already formatted for insertion.
`);
