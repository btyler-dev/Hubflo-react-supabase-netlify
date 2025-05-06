import * as fs from "fs";
import * as path from "path";
import { createClient } from "@supabase/supabase-js";
import { v4 as uuidv4 } from "uuid";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const openaiApiKey = process.env.VITE_OPENAI_API_KEY!;

if (!supabaseUrl || !supabaseServiceKey || !openaiApiKey) {
  console.error("Required environment variables are missing");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Create text splitter
const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 512,
  chunkOverlap: 64,
});

/**
 * Creates an embedding vector using OpenAI's text-embedding-3-small model
 */
async function getOpenAIEmbedding(text: string): Promise<number[]> {
  try {
    const response = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: "text-embedding-3-small",
        input: text,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        `OpenAI API error: ${response.status} - ${
          errorData.error?.message || "Unknown error"
        }`
      );
    }

    const data = await response.json();
    return data.data[0].embedding;
  } catch (error) {
    console.error("Error generating embedding:", error);
    throw error;
  }
}

/**
 * Upserts an embedding into the database
 */
async function upsertEmbedding(
  text: string,
  metadata: {
    document_type: string;
    source: string;
    organization_id?: string;
  }
) {
  try {
    // Generate embedding vector
    const vector = await getOpenAIEmbedding(text);

    // Insert into database
    const { data, error } = await supabase.from("embeddings").upsert({
      id: uuidv4(),
      content: text,
      document_type: metadata.document_type,
      source: metadata.source,
      organization_id: metadata.organization_id,
      embedding: vector,
      model: "text-embedding-3-small",
    });

    if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (error) {
    console.error("Error upserting embedding:", error);
    return { success: false, error };
  }
}

/**
 * Processes markdown files from a directory
 */
async function processMarkdownFiles(directoryPath: string) {
  try {
    const files = fs
      .readdirSync(directoryPath)
      .filter((file) => file.endsWith(".md") || file.endsWith(".mdx"));

    console.log(`Found ${files.length} markdown files in ${directoryPath}`);

    for (const file of files) {
      const filePath = path.join(directoryPath, file);
      const content = fs.readFileSync(filePath, "utf8");

      // Split text into chunks
      const chunks = await textSplitter.createDocuments([content]);

      console.log(`Processing ${file}: ${chunks.length} chunks`);

      // Create embeddings for each chunk
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        console.log(`Embedding chunk ${i + 1}/${chunks.length} from ${file}`);

        await upsertEmbedding(chunk.pageContent, {
          document_type: "doc",
          source: file,
        });

        // Sleep to avoid rate limits
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }

    console.log("Finished processing markdown files");
  } catch (error) {
    console.error("Error processing markdown files:", error);
  }
}

/**
 * Fetches and processes rules from the database
 */
async function processRules() {
  try {
    const { data: rules, error } = await supabase.from("rules").select("*");

    if (error) {
      throw error;
    }

    console.log(`Found ${rules.length} rules in the database`);

    for (const rule of rules) {
      // Combine when and then conditions for context
      const content = `Rule: ${rule.title || "Untitled Rule"}\nWhen: ${
        rule.when_condition
      }\nThen: ${rule.then_action}`;

      // Create embedding
      console.log(`Embedding rule: ${rule.id}`);
      await upsertEmbedding(content, {
        document_type: "rule",
        source: `rule-${rule.id}`,
        organization_id: rule.organization_id,
      });

      // Sleep to avoid rate limits
      await new Promise((resolve) => setTimeout(resolve, 200));
    }

    console.log("Finished processing rules");
  } catch (error) {
    console.error("Error processing rules:", error);
  }
}

/**
 * Fetches and processes FAQ/knowledge items from the database
 */
async function processKnowledgeItems() {
  try {
    const { data: items, error } = await supabase
      .from("knowledge_items")
      .select("*");

    if (error) {
      throw error;
    }

    console.log(`Found ${items.length} knowledge items in the database`);

    for (const item of items) {
      // Format content
      const content = `${item.title || "Untitled"}\n\n${item.content}`;

      // Split text into chunks if content is large
      const chunks = await textSplitter.createDocuments([content]);

      console.log(
        `Processing knowledge item ${item.id}: ${chunks.length} chunks`
      );

      // Create embeddings for each chunk
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        console.log(
          `Embedding chunk ${i + 1}/${chunks.length} from knowledge item ${
            item.id
          }`
        );

        await upsertEmbedding(chunk.pageContent, {
          document_type: "faq",
          source: `knowledge-${item.id}`,
          organization_id: item.organization_id,
        });

        // Sleep to avoid rate limits
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }

    console.log("Finished processing knowledge items");
  } catch (error) {
    console.error("Error processing knowledge items:", error);
  }
}

/**
 * Main function to run the seeding process
 */
async function main() {
  console.log("Starting embedding seeding process...");

  // Process markdown files
  await processMarkdownFiles("./"); // Root directory for README.md

  // Process rules
  await processRules();

  // Process knowledge items
  await processKnowledgeItems();

  console.log("Embedding seeding process completed!");
}

// Run the script
main().catch(console.error);
