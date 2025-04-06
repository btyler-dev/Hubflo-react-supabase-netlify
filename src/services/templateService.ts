
import { supabase } from "@/integrations/supabase/client";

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
    const { id: templateId, is_template, public_id, greeting, ...templateFields } = templateData;
    
    // Create a new agent based on the template
    const { data: newAgent, error } = await supabase
      .from("agents")
      .insert({
        ...templateFields,
        organization_id: organizationId,
        created_by: userId,
        is_template: false,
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

// New functions to add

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
      is_active: true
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

/**
 * Creates a default law template if none exists
 */
export const createDefaultLawTemplate = async (organizationId: string, userId: string) => {
  try {
    const defaultTemplate = {
      title: "General Law Practice",
      description: "A general law practice agent that can assist with basic legal inquiries and client intake.",
      agent_name: "Legal Assistant",
      welcome_message: "Welcome to our legal practice. How can I assist you today?",
      category: "law",
      is_template: true,
      organization_id: organizationId,
      created_by: userId,
      public_id: crypto.randomUUID(),
      system_prompt: "You are a helpful legal assistant for a law firm. Assist potential clients with their legal inquiries professionally and ethically. Collect relevant information and explain general legal concepts, but avoid giving specific legal advice.",
      is_active: true
    };
    
    const { data, error } = await supabase
      .from("agents")
      .insert(defaultTemplate)
      .select("*")
      .single();
    
    if (error) {
      console.error("Error creating default law template:", error);
      return { error };
    }
    
    return { data };
  } catch (error: any) {
    console.error("Error creating default law template:", error);
    return { error };
  }
};
