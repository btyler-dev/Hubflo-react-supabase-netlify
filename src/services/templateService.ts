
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

export const fetchTemplateCategories = async () => {
  try {
    const { data, error } = await supabase
      .from("template_categories")
      .select("*")
      .order("name");

    if (error) {
      console.error("Error fetching template categories:", error);
      return { error };
    }

    return { data };
  } catch (error: any) {
    console.error("Error fetching template categories:", error);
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

export const createTemplateAgent = async (templateData: any, categoryName: string = "General") => {
  try {
    // Make sure we're creating a template
    const agentData = {
      ...templateData,
      is_template: true,
      public_id: crypto.randomUUID(), // Generate UUID for public access
      is_active: true,
      category: categoryName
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

export const deleteTemplateAgent = async (templateId: string) => {
  try {
    // First delete related form fields
    const { error: fieldsError } = await supabase
      .from("form_fields")
      .delete()
      .eq("agent_id", templateId);
      
    if (fieldsError) {
      console.error("Error deleting template form fields:", fieldsError);
      return { error: fieldsError };
    }
    
    // Then delete the agent template
    const { data, error } = await supabase
      .from("agents")
      .delete()
      .eq("id", templateId)
      .select();
      
    if (error) {
      console.error("Error deleting template agent:", error);
      return { error };
    }
    
    return { data };
  } catch (error: any) {
    console.error("Error deleting template agent:", error);
    return { error };
  }
};

export const deleteLawPracticeTemplate = async () => {
  try {
    const { data: templates, error } = await supabase
      .from("agents")
      .select("id, title")
      .eq("is_template", true)
      .eq("category", "Law")
      .eq("title", "General Law Practice");
      
    if (error) {
      console.error("Error finding law practice template:", error);
      return { error };
    }
    
    if (templates && templates.length > 0) {
      const templateId = templates[0].id;
      return await deleteTemplateAgent(templateId);
    }
    
    return { data: null, message: "Template not found" };
  } catch (error: any) {
    console.error("Error in deleteLawPracticeTemplate:", error);
    return { error };
  }
};
