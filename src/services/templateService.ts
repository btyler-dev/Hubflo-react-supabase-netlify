
import { supabase } from "@/integrations/supabase/client";

// Function to fetch all template agents
export const fetchTemplateAgents = async () => {
  try {
    const { data, error } = await supabase
      .from("agents")
      .select("*")
      .eq("is_template", true)
      .order("title");
      
    if (error) throw error;
    return { data, error: null };
  } catch (error: any) {
    console.error("Error fetching template agents:", error);
    return { data: null, error };
  }
};

// Function to create a new agent from a template
export const createAgentFromTemplate = async (template: any, organizationId: string, userId: string) => {
  try {
    // Extract the fields we want to copy from the template
    const {
      id: templateId, // We don't copy the ID
      created_at, // We don't copy these timestamps
      updated_at,
      created_by, // We use the current user instead
      organization_id, // We use the user's organization
      is_template, // Set to false for the new agent
      category, // Don't copy the category for non-templates
      ...templateData
    } = template;

    // Create a new agent based on the template
    const { data, error } = await supabase
      .from("agents")
      .insert({
        ...templateData,
        organization_id: organizationId,
        created_by: userId,
        // Make sure this is not marked as a template
        is_template: false
      })
      .select()
      .single();

    if (error) throw error;
    
    // Copy form fields from the template
    if (templateId) {
      const { data: formFields, error: fieldsError } = await supabase
        .from("form_fields")
        .select("*")
        .eq("agent_id", templateId);
        
      if (fieldsError) throw fieldsError;
      
      if (formFields && formFields.length > 0) {
        // Prepare form fields for insertion
        const newFormFields = formFields.map(field => ({
          title: field.title,
          field_key: field.field_key,
          is_required: field.is_required,
          position: field.position,
          agent_id: data.id
        }));
        
        // Insert form fields for the new agent
        const { error: insertError } = await supabase
          .from("form_fields")
          .insert(newFormFields);
          
        if (insertError) throw insertError;
      }
    }

    return { data, error: null };
  } catch (error: any) {
    console.error("Error creating agent from template:", error);
    return { data: null, error };
  }
};

// Function to create a new template agent (admin only)
export const createTemplateAgent = async (templateData: any) => {
  try {
    // Ensure it's marked as a template
    const { data, error } = await supabase
      .from("agents")
      .insert({
        ...templateData,
        is_template: true
      })
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error: any) {
    console.error("Error creating template agent:", error);
    return { data: null, error };
  }
};

// Function to convert a hardcoded template to a database template
export const convertHardcodedTemplateToDb = async (template: any, organizationId: string, userId: string) => {
  try {
    const { data, error } = await supabase
      .from("agents")
      .insert({
        title: template.name,
        description: `${template.idealFor} - ${template.handles}`,
        agent_name: template.name,
        category: template.category || 'law',
        is_template: true,
        organization_id: organizationId,
        created_by: userId,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error: any) {
    console.error("Error converting template:", error);
    return { data: null, error };
  }
};
