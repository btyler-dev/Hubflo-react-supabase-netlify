import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import fetch from "node-fetch";
import FormData from "form-data";

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const openaiApiKey = process.env.OPENAI_API_KEY!;

// Check for required env vars
if (!supabaseUrl || !supabaseServiceKey || !openaiApiKey) {
  console.error("Required environment variables are missing");
  process.exit(1);
}

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function uploadFileToOpenAI(filePath: string, metadata: any) {
  const formData = new FormData();
  formData.append("file", fs.createReadStream(filePath));
  formData.append("purpose", "assistants");
  formData.append("metadata", JSON.stringify(metadata));

  console.log(`Uploading file: ${filePath}`);

  const response = await fetch("https://api.openai.com/v1/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openaiApiKey}`,
    },
    // @ts-ignore - FormData is compatible with body
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `OpenAI API error: ${response.status} - ${JSON.stringify(errorData)}`
    );
  }

  return await response.json();
}

async function getOrCreateVectorStore(name: string) {
  // Check if vector store exists
  const response = await fetch("https://api.openai.com/v1/vector_stores", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${openaiApiKey}`,
      "OpenAI-Beta": "assistants=v2",
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `OpenAI API error: ${response.status} - ${JSON.stringify(errorData)}`
    );
  }

  const vectorStores = await response.json();
  const existingStore = vectorStores.data?.find(
    (store: any) => store.name === name
  );

  if (existingStore) {
    console.log(`Using existing vector store: ${existingStore.id} (${name})`);
    return existingStore;
  }

  // Create new vector store
  const createResponse = await fetch(
    "https://api.openai.com/v1/vector_stores",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        "OpenAI-Beta": "assistants=v2",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
    }
  );

  if (!createResponse.ok) {
    const errorData = await createResponse.json();
    throw new Error(
      `OpenAI API error: ${createResponse.status} - ${JSON.stringify(
        errorData
      )}`
    );
  }

  const newStore = await createResponse.json();
  console.log(`Created new vector store: ${newStore.id} (${name})`);
  return newStore;
}

async function attachFileToVectorStore(vectorStoreId: string, fileId: string) {
  const response = await fetch(
    `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        "OpenAI-Beta": "assistants=v2",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file_id: fileId }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `OpenAI API error: ${response.status} - ${JSON.stringify(errorData)}`
    );
  }

  return await response.json();
}

async function downloadFileFromStorage(filePath: string, outputPath: string) {
  const { data, error } = await supabase.storage
    .from("knowledge_files")
    .download(filePath);

  if (error) {
    throw error;
  }

  fs.writeFileSync(outputPath, Buffer.from(await data.arrayBuffer()));
  return outputPath;
}

async function run() {
  try {
    // Get all organizations
    const { data: orgs, error: orgsError } = await supabase
      .from("organizations")
      .select("id, name");

    if (orgsError) {
      throw orgsError;
    }

    console.log(`Found ${orgs.length} organizations`);

    // Create temp dir for downloaded files
    const tempDir = path.join(__dirname, "temp");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }

    for (const org of orgs) {
      // Get knowledge items for this organization
      const { data: items, error: itemsError } = await supabase
        .from("knowledge_items")
        .select("*")
        .eq("organization_id", org.id)
        .eq("type", "file");

      if (itemsError) {
        console.error(
          `Error fetching knowledge items for org ${org.id}:`,
          itemsError
        );
        continue;
      }

      if (!items || items.length === 0) {
        console.log(`No file knowledge items found for org ${org.id}`);
        continue;
      }

      console.log(
        `Processing ${items.length} file knowledge items for organization ${org.name} (${org.id})`
      );

      // Create vector store for this organization
      const vectorStoreName = `knowledge-${org.id}`;
      let vectorStore;

      try {
        vectorStore = await getOrCreateVectorStore(vectorStoreName);

        // Save mapping in the database
        const { error: mappingError } = await supabase
          .from("vector_store_mappings")
          .upsert(
            {
              organization_id: org.id,
              vector_store_id: vectorStore.id,
              updated_at: new Date().toISOString(),
            },
            {
              onConflict: "organization_id",
            }
          );

        if (mappingError) {
          console.error(`Error saving vector store mapping:`, mappingError);
        }
      } catch (error) {
        console.error(`Error creating vector store for org ${org.id}:`, error);
        continue;
      }

      // Process each knowledge item
      for (const item of items) {
        try {
          if (!item.file_path) {
            console.log(`Skipping item ${item.id} - no file path`);
            continue;
          }

          // Download file from Supabase storage
          const tempFilePath = path.join(
            tempDir,
            `temp-${uuidv4()}-${item.file_name || "file"}`
          );
          await downloadFileFromStorage(item.file_path, tempFilePath);

          console.log(`Downloaded file: ${item.file_path} to ${tempFilePath}`);

          // Upload to OpenAI
          const metadata = {
            title: item.title || item.file_name || "Untitled",
            description: item.description || "",
            organization_id: org.id,
          };

          const fileUpload = await uploadFileToOpenAI(tempFilePath, metadata);
          console.log(
            `Uploaded file to OpenAI: ${fileUpload.id} (${
              item.title || item.file_name
            })`
          );

          // Attach to vector store
          await attachFileToVectorStore(vectorStore.id, fileUpload.id);
          console.log(
            `Attached file ${fileUpload.id} to vector store ${vectorStore.id}`
          );

          // Clean up temp file
          fs.unlinkSync(tempFilePath);
        } catch (error) {
          console.error(`Error processing knowledge item ${item.id}:`, error);
        }
      }
    }

    // Clean up temp dir
    if (fs.existsSync(tempDir)) {
      fs.rmdirSync(tempDir, { recursive: true });
    }

    console.log("Migration completed");
  } catch (error) {
    console.error("Migration error:", error);
  }
}

run();
