// Script to parse templates.md and prepare data for insertion into agents table

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the templates markdown file
const templatesMdPath = path.join(
  __dirname,
  "../.cursor/specs/ai_templates/templates.md"
);
const templatesContent = fs.readFileSync(templatesMdPath, "utf8");

// Organization ID from the Supabase project (valid UUID from the database)
// Using Sedaghat Laww organization which has super_admin privileges and already contains templates
const organizationId = "f3b76321-f5ae-4402-a795-5a500b9744ec";
// Use the same creator ID as the existing templates
const createdBy = "5571e63a-e1e4-47ef-acda-53084bb30534";

// Helper function to extract data from markdown
function extractTemplates(content) {
  const templates = [];

  // Split content by industry sections
  const industriesSections = content
    .split(/^## /gm)
    .filter((section) => section.trim() !== "");

  industriesSections.forEach((industrySection) => {
    const lines = industrySection.split("\n");
    const industryName = lines[0].trim();

    // Extract category color and icon
    const categoryColorMatch = industrySection.match(
      /\*\*Category Color:\*\* ([^)]+)/
    );
    const categoryIconMatch = industrySection.match(
      /\*\*Category Icon:\*\* ([^\n]+)/
    );

    const categoryColor = categoryColorMatch
      ? categoryColorMatch[1].trim()
      : null;
    const categoryIcon = categoryIconMatch ? categoryIconMatch[1].trim() : null;

    // Split by agent templates
    const agentSections = industrySection
      .split(/^### \d+\. /gm)
      .filter((section, index) => index > 0);

    agentSections.forEach((agentSection) => {
      const agent = {};

      // Extract basic agent info
      const nameMatch = agentSection.match(/\*\*Name:\*\* ([^\n]+)/);
      const botIconMatch = agentSection.match(/\*\*Bot Icon:\*\* ([^\n]+)/);
      const descriptionMatch = agentSection.match(
        /\*\*Description:\*\* ([^\n]+)/
      );

      agent.title = nameMatch ? nameMatch[1].trim() : "Unnamed Agent";
      agent.agent_name = nameMatch ? nameMatch[1].trim() : "Unnamed Agent";
      agent.avatar_url = botIconMatch ? botIconMatch[1].trim() : null;
      agent.description = descriptionMatch ? descriptionMatch[1].trim() : null;

      // Extract detailed instructions
      const instructionsMatch = agentSection.match(
        /\*\*Detailed Instructions:\*\* ([\s\S]*?)(?=\*\*Welcome Message|\*\*Conversation Starters|$)/
      );
      agent.instructions = instructionsMatch
        ? instructionsMatch[1].trim()
        : null;

      // Extract welcome message
      const welcomeMessageMatch = agentSection.match(
        /\*\*Welcome Message:\*\* "([\s\S]*?)"/
      );
      agent.welcome_message = welcomeMessageMatch
        ? welcomeMessageMatch[1].trim()
        : null;

      // Extract conversation starters
      const conversationStartersSection = agentSection.match(
        /\*\*Conversation Starters:\*\*([\s\S]*?)(?=\*\*Fields to Collect|$)/
      );
      if (conversationStartersSection) {
        // Look for lines that start with "- " in the conversation starters section
        const startersLines = conversationStartersSection[1]
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.startsWith("- "));

        agent.conversation_starters = startersLines.map((line) =>
          line.substring(2).trim()
        );
      } else {
        agent.conversation_starters = [];
      }

      // Set required and common fields
      agent.organization_id = organizationId;
      agent.created_by = createdBy;
      agent.is_template = true;
      agent.is_active = true;
      agent.is_public = false;
      agent.category = industryName;

      // Additional metadata
      agent.contact_info = {};

      templates.push(agent);
    });
  });

  return templates;
}

const templates = extractTemplates(templatesContent);

// Output the prepared data
const outputPath = path.join(__dirname, "templates_data.json");
fs.writeFileSync(outputPath, JSON.stringify(templates, null, 2));

console.log(
  `${templates.length} templates prepared and saved to ${outputPath}`
);

// Export for use in other modules
export { templates };
