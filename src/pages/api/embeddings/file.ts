import { NextApiRequest, NextApiResponse } from "next";
import { createServerSupabaseClient } from "@supabase/auth-helpers-nextjs";
import { upsertEmbedding } from "@/services/embeddingService";
import { v4 as uuidv4 } from "uuid";
import { IncomingForm } from "formidable";
import fs from "fs";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";

// Disable the default body parser to handle form data
export const config = {
  api: {
    bodyParser: false,
  },
};

// Helper function to parse form data
const parseForm = (
  req: NextApiRequest
): Promise<{ fields: any; files: any }> => {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      keepExtensions: true,
    });

    form.parse(req, (err, fields, files) => {
      if (err) return reject(err);
      resolve({ fields, files });
    });
  });
};

// Helper function to read file content
const readFileContent = (filePath: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    fs.readFile(filePath, "utf8", (err, data) => {
      if (err) return reject(err);
      resolve(data);
    });
  });
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST method
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Create authenticated Supabase client
    const supabase = createServerSupabaseClient({ req, res });

    // Check if user is authenticated
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // Parse form data
    const { fields, files } = await parseForm(req);
    const file = files.file;
    const organizationId = fields.organizationId?.[0] || fields.organizationId;

    if (!file || !organizationId) {
      return res.status(400).json({ error: "Missing file or organization ID" });
    }

    // Check if user has access to this organization
    const { data: orgMember, error: orgError } = await supabase
      .from("organization_members")
      .select("*")
      .eq("user_id", session.user.id)
      .eq("organization_id", organizationId)
      .single();

    if (orgError || !orgMember) {
      return res
        .status(403)
        .json({ error: "You do not have access to this organization" });
    }

    // Read file content
    const content = await readFileContent(file.filepath);

    // Create text splitter for chunking
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 512,
      chunkOverlap: 64,
    });

    // Split content into chunks
    const chunks = await textSplitter.createDocuments([content]);

    // Process each chunk
    const results = [];
    for (const chunk of chunks) {
      const id = uuidv4();
      const result = await upsertEmbedding(id, chunk.pageContent, {
        document_type: "doc",
        source: file.originalFilename || "uploaded-file",
        organization_id: organizationId,
      });

      results.push(result);
    }

    // Clean up temp file
    fs.unlinkSync(file.filepath);

    return res.status(200).json({
      success: true,
      chunks: chunks.length,
      failed: results.filter((r) => !r.success).length,
    });
  } catch (error) {
    console.error("Error in file embeddings API:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
