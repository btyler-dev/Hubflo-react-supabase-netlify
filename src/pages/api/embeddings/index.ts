import { NextApiRequest, NextApiResponse } from "next";
import { createServerSupabaseClient } from "@supabase/auth-helpers-nextjs";
import {
  upsertEmbedding,
  EmbeddingMetadata,
} from "@/services/embeddingService";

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

    // Extract request body
    const { id, text, meta } = req.body;

    // Validate input
    if (!id || !text || !meta) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Make sure organization_id is present
    if (!meta.organization_id) {
      return res.status(400).json({ error: "Missing organization_id" });
    }

    // Check if user has access to this organization
    const { data: orgMember, error: orgError } = await supabase
      .from("organization_members")
      .select("*")
      .eq("user_id", session.user.id)
      .eq("organization_id", meta.organization_id)
      .single();

    if (orgError || !orgMember) {
      return res
        .status(403)
        .json({ error: "You do not have access to this organization" });
    }

    // Create embedding
    const result = await upsertEmbedding(id, text, meta as EmbeddingMetadata);

    if (!result.success) {
      return res
        .status(500)
        .json({ error: "Failed to create embedding", details: result.error });
    }

    return res.status(200).json({ success: true, id });
  } catch (error) {
    console.error("Error in embeddings API:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
