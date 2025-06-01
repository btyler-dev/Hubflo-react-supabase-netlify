import { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Check if user is authenticated and is super admin
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get user's profile to check organization
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .single();

    if (profileError || !profile?.organization_id) {
      return res.status(403).json({ error: "Access denied - no organization" });
    }

    // Check if organization is super admin
    const { data: organization, error: orgError } = await supabase
      .from("organizations")
      .select("is_super_admin")
      .eq("id", profile.organization_id)
      .single();

    if (orgError || !organization?.is_super_admin) {
      return res.status(403).json({ error: "Access denied - not super admin" });
    }

    const { vectorStoreId } = req.body;

    if (!vectorStoreId) {
      return res.status(400).json({ error: "Vector store ID is required" });
    }

    // Get OpenAI API key from environment
    const openAIApiKey = process.env.OPENAI_API_KEY;
    if (!openAIApiKey) {
      return res.status(500).json({ error: "OpenAI API key not configured" });
    }

    // Call OpenAI API to list vector store files
    const openAIResponse = await fetch(
      `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
          "Content-Type": "application/json",
          "OpenAI-Beta": "assistants=v2",
        },
      }
    );

    if (!openAIResponse.ok) {
      const errorData = await openAIResponse.text();
      console.error("OpenAI API error:", errorData);
      return res.status(openAIResponse.status).json({
        error: `OpenAI API error: ${openAIResponse.statusText}`,
        details: errorData,
      });
    }

    const filesData = await openAIResponse.json();
    
    // Return the raw response from OpenAI
    return res.status(200).json(filesData);

  } catch (error) {
    console.error("Error fetching vector store files:", error);
    return res.status(500).json({
      error: "Internal server error",
      details: error instanceof Error ? error.message : String(error),
    });
  }
} 