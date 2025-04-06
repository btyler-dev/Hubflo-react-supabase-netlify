
import { supabase } from "@/integrations/supabase/client";

// Interface for Template Agent
export interface TemplateAgent {
  id: string;
  title: string;
  description?: string | null;
  agent_name?: string | null;
  welcome_message?: string | null;
  category?: string | null;
  is_template: boolean;
  [key: string]: any;
}

// Interface for Form Field
export interface FormField {
  id?: string;
  title: string;
  field_key: string;
  is_required: boolean;
  agent_id: string;
  position: number;
  created_at?: string;
  updated_at?: string;
}

// Function to fetch all template agents
export const fetchTemplateAgents = async (): Promise<{ data: TemplateAgent[] | null, error: any }> => {
  try {
    const { data, error } = await supabase
      .from("agents")
      .select("*")
      .eq("is_template", true)
      .order("title");
      
    if (error) throw error;
    return { data: data as TemplateAgent[], error: null };
  } catch (error: any) {
    console.error("Error fetching template agents:", error);
    return { data: null, error };
  }
};

// Function to create a new agent from a template
export const createAgentFromTemplate = async (template: TemplateAgent, organizationId: string, userId: string) => {
  try {
    // Extract the fields we don't want to copy from the template
    const {
      id: templateId,
      created_at,
      updated_at,
      created_by,
      organization_id,
      is_template,
      public_id,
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
        is_template: false,
        is_active: true
      })
      .select()
      .single();

    if (error) throw error;

    // Copy form fields from the template to the new agent
    if (data) {
      // Get form fields from template
      const { data: formFields, error: formFieldsError } = await supabase
        .from("form_fields")
        .select("*")
        .eq("agent_id", templateId);

      if (formFieldsError) throw formFieldsError;

      // If there are form fields, copy them to the new agent
      if (formFields && formFields.length > 0) {
        const newFormFields = formFields.map(field => {
          const { 
            id, 
            created_at, 
            updated_at, 
            agent_id,
            ...fieldData 
          } = field;
          
          return {
            ...fieldData,
            agent_id: data.id
          };
        });

        const { error: insertFieldsError } = await supabase
          .from("form_fields")
          .insert(newFormFields);

        if (insertFieldsError) {
          console.error("Error copying form fields:", insertFieldsError);
          // Continue with agent creation even if form field copy fails
        }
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
