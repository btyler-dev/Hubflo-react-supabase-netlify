import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

// Use the proper type from the database types
type TemplateAgent = Tables<"agents">;

// Get the Supabase URL and build the functions URL from it
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
// Convert from https://[project-ref].supabase.co to https://[project-ref].functions.supabase.co
const SUPABASE_FUNCTIONS_URL = SUPABASE_URL?.replace(
  "supabase.co",
  "functions.supabase.co"
);
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const fetchTemplateAgents = async (
  params: { is_template?: boolean; search?: string; category?: string } = {
    is_template: true,
  }
) => {
  try {
    if (!SUPABASE_FUNCTIONS_URL) {
      throw new Error("VITE_SUPABASE_URL environment variable is not set");
    }

    const response = await fetch(`${SUPABASE_FUNCTIONS_URL}/agent-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify(params),
    });
    const { data, error } = await response.json();
    if (error) {
      console.error("Error fetching template agents (edge function):", error);
      return { error };
    }
    return { data };
  } catch (error: unknown) {
    console.error("Error fetching template agents (edge function):", error);
    return { error };
  }
};

export const createAgentFromTemplate = async (
  templateData: TemplateAgent,
  organizationId: string,
  userId: string
) => {
  try {
    console.log("Creating agent from template:", templateData.title);

    // Extract fields that should be kept from the original template
    const {
      id: templateId,
      is_template,
      public_id,
      ...templateFields
    } = templateData;

    // Create a new agent based on the template
    const { data: newAgent, error } = await supabase
      .from("agents")
      .insert({
        ...templateFields,
        organization_id: organizationId,
        created_by: userId,
        is_template: false,
        category: templateFields.category || "unknown", // Default to 'unknown' if no category
        banner: templateFields.banner || null, // Make sure banner is copied from the template
        // Generate a new public_id instead of copying from the template
        public_id: crypto.randomUUID(),
      })
      .select("*")
      .single();

    if (error) {
      console.error("Error creating agent from template:", error);
      return { error };
    }

    // Copy form fields if any exist
    try {
      const { data: formFields } = await supabase
        .from("form_fields")
        .select("*")
        .eq("agent_id", templateId);

      if (formFields && formFields.length > 0) {
        console.log(`Copying ${formFields.length} form fields from template`);

        const formFieldsToInsert = formFields.map((field) => {
          // Exclude the id from the original field
          const { id, agent_id, ...fieldData } = field;

          // Return a new field object with the new agent_id
          return {
            ...fieldData,
            agent_id: newAgent.id,
          };
        });

        const { error: formFieldsError } = await supabase
          .from("form_fields")
          .insert(formFieldsToInsert);

        if (formFieldsError) {
          console.error("Error copying form fields:", formFieldsError);
          // Continue anyway, as the agent was created successfully
        }
      }
    } catch (formFieldsErr) {
      console.error("Error handling form fields:", formFieldsErr);
      // Continue anyway, as the agent was created successfully
    }

    return { data: newAgent };
  } catch (error) {
    console.error("Exception in createAgentFromTemplate:", error);
    return { error };
  }
};

/**
 * Creates a new template agent
 */
export const createTemplateAgent = async (
  templateData: Partial<TemplateAgent> & {
    title: string;
    created_by: string;
    organization_id: string;
  }
) => {
  try {
    // Make sure we're creating a template
    const agentData = {
      ...templateData,
      is_template: true,
      public_id: crypto.randomUUID(), // Generate UUID for public access
      is_active: true,
      category: templateData.category || "unknown", // Default to 'unknown' if no category
      banner: templateData.banner || null, // Make sure banner is null if not provided
    };

    const { data, error } = await supabase
      .from("agents")
      .insert(agentData)
      .select("*")
      .single();

    if (error) {
      console.error("Error creating template agent:", error);
      return { error };
    }

    return { data };
  } catch (error: unknown) {
    console.error("Error creating template agent:", error);
    return { error };
  }
};

// Add the banners to the template agents
export const updateTemplateAgentBanners = async () => {
  try {
    // Update CPA Firms template with the tax form image
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/f01a31b6-aaa4-4eb7-8831-868203cc4044.png",
      })
      .eq("title", "Lead Generation – CPA Firms")
      .eq("is_template", true);

    // Update General Law Firm template with the scales of justice image
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/3a2f3bd0-41de-48a9-a33d-683d10bec9d8.png",
      })
      .eq("title", "Lead Generation – General Law Firm")
      .eq("is_template", true);

    // Update Immigration Law template with the passport image
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/2fdff863-ca1c-46ff-b1c7-b570fd70f17c.png",
      })
      .eq("title", "Lead Generation – Immigration Law")
      .eq("is_template", true);

    return { success: true };
  } catch (error) {
    console.error("Error updating template banners:", error);
    return { error };
  }
};
