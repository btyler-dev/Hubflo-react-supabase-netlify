
import { supabase } from "@/integrations/supabase/client";

// Define a consistent template agent type to use throughout the service
type TemplateAgent = {
  id: string;
  title: string;
  description: string | null;
  agent_name: string | null;
  is_template: boolean;
  organization_id: string;
  category: string | null;
  banner: string | null;  // Ensure banner is defined in the type
  [key: string]: any;
};

export const fetchTemplateAgents = async () => {
  try {
    const { data, error } = await supabase
      .from("agents")
      .select("*")
      .eq("is_template", true);

    if (error) {
      console.error("Error fetching template agents:", error);
      return { error };
    }

    return { data };
  } catch (error: any) {
    console.error("Error fetching template agents:", error);
    return { error };
  }
};

export const createAgentFromTemplate = async (
  templateData: any,
  organizationId: string,
  userId: string
) => {
  try {
    console.log("Creating agent from template:", templateData.title);
    
    // Extract fields that should be kept from the original template
    const { id: templateId, is_template, public_id, ...templateFields } = templateData;
    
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
        public_id: crypto.randomUUID()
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
        
        const formFieldsToInsert = formFields.map(field => {
          // Exclude the id from the original field
          const { id, agent_id, ...fieldData } = field;
          
          // Return a new field object with the new agent_id
          return {
            ...fieldData,
            agent_id: newAgent.id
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
export const createTemplateAgent = async (templateData: any) => {
  try {
    // Make sure we're creating a template
    const agentData = {
      ...templateData,
      is_template: true,
      public_id: crypto.randomUUID(), // Generate UUID for public access
      is_active: true,
      category: templateData.category || "unknown", // Default to 'unknown' if no category
      banner: templateData.banner || null // Make sure banner is null if not provided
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
  } catch (error: any) {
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
        banner: "/lovable-uploads/f01a31b6-aaa4-4eb7-8831-868203cc4044.png"
      })
      .eq("title", "Lead Generation – CPA Firms")
      .eq("is_template", true);
      
    // Update General Law Firm template with the scales of justice image
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/3a2f3bd0-41de-48a9-a33d-683d10bec9d8.png"
      })
      .eq("title", "Lead Generation – General Law Firm")
      .eq("is_template", true);
      
    // Update Immigration Law template with the passport image
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/2fdff863-ca1c-46ff-b1c7-b570fd70f17c.png"
      })
      .eq("title", "Lead Generation – Immigration Law")
      .eq("is_template", true);
      
    return { success: true };
  } catch (error) {
    console.error("Error updating template banners:", error);
    return { error };
  }
};
