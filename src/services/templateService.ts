import { supabase } from "@/integrations/supabase/client";

// Interface for Template Agent
export interface TemplateAgent {
  id: string;
  title: string;
  description?: string | null;
  agent_name?: string | null;
  welcome_message?: string | null;
  is_template: boolean;
  instructions?: string | null;
  restrictions?: string | null;
  general_instructions?: string | null;
  general_restrictions?: string | null;
  tone_of_voice?: string | null;
  conversation_starters?: string[] | null;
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
    console.log("Fetching template agents...");
    const { data, error } = await supabase
      .from("agents")
      .select("*")
      .eq("is_template", true)
      .order("title");
      
    if (error) {
      console.error("Error fetching template agents:", error);
      throw error;
    }
    
    console.log("Templates fetched:", data?.length || 0, "templates");
    return { data: data as TemplateAgent[], error: null };
  } catch (error: any) {
    console.error("Exception fetching template agents:", error);
    return { data: null, error };
  }
};

// Function to fetch a single template agent by ID
export const fetchTemplateAgentById = async (id: string): Promise<{ data: TemplateAgent | null, error: any }> => {
  try {
    const { data, error } = await supabase
      .from("agents")
      .select("*")
      .eq("id", id)
      .eq("is_template", true)
      .single();
      
    if (error) throw error;
    return { data: data as TemplateAgent, error: null };
  } catch (error: any) {
    console.error("Error fetching template agent:", error);
    return { data: null, error };
  }
};

// Function to fetch form fields for a template
export const fetchTemplateFormFields = async (templateId: string): Promise<{ data: FormField[] | null, error: any }> => {
  try {
    const { data, error } = await supabase
      .from("form_fields")
      .select("*")
      .eq("agent_id", templateId)
      .order("position");
      
    if (error) throw error;
    return { data: data as FormField[], error: null };
  } catch (error: any) {
    console.error("Error fetching template form fields:", error);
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
export const createTemplateAgent = async (templateData: { 
  title: string; // Making sure title is required
  description?: string; 
  agent_name?: string; 
  welcome_message?: string;
  instructions?: string;
  restrictions?: string;
  general_instructions?: string;
  general_restrictions?: string;
  tone_of_voice?: string;
  conversation_starters?: string[];
}, userId: string, organizationId: string) => {
  try {
    console.log("Creating template agent with data:", { 
      ...templateData, 
      userId, 
      organizationId 
    });
    
    // Ensure it's marked as a template and has required fields
    const { data, error } = await supabase
      .from("agents")
      .insert({
        title: templateData.title,
        description: templateData.description || null,
        agent_name: templateData.agent_name || null,
        welcome_message: templateData.welcome_message || null,
        instructions: templateData.instructions || null,
        restrictions: templateData.restrictions || null,
        general_instructions: templateData.general_instructions || null,
        general_restrictions: templateData.general_restrictions || null,
        tone_of_voice: templateData.tone_of_voice || null,
        conversation_starters: templateData.conversation_starters || null,
        is_template: true,
        created_by: userId,
        organization_id: organizationId
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating template agent:", error);
      throw error;
    }
    
    console.log("Template created successfully:", data);
    return { data, error: null };
  } catch (error: any) {
    console.error("Exception creating template agent:", error);
    return { data: null, error };
  }
};

// Function to update an existing template agent
export const updateTemplateAgent = async (id: string, templateData: Partial<TemplateAgent>) => {
  try {
    const { data, error } = await supabase
      .from("agents")
      .update(templateData)
      .eq("id", id)
      .eq("is_template", true)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error: any) {
    console.error("Error updating template agent:", error);
    return { data: null, error };
  }
};

// Function to delete a template agent
export const deleteTemplateAgent = async (id: string) => {
  try {
    // First delete associated form fields
    const { error: formFieldsError } = await supabase
      .from("form_fields")
      .delete()
      .eq("agent_id", id);
      
    if (formFieldsError) throw formFieldsError;
    
    // Then delete the template
    const { error } = await supabase
      .from("agents")
      .delete()
      .eq("id", id)
      .eq("is_template", true);

    if (error) throw error;
    return { error: null };
  } catch (error: any) {
    console.error("Error deleting template agent:", error);
    return { error };
  }
};

// Function to save form fields for a template
export const saveTemplateFormFields = async (templateId: string, formFields: Omit<FormField, 'id' | 'created_at' | 'updated_at'>[]) => {
  try {
    // Delete existing form fields
    const { error: deleteError } = await supabase
      .from("form_fields")
      .delete()
      .eq("agent_id", templateId);
      
    if (deleteError) throw deleteError;
    
    // Insert new form fields if there are any
    if (formFields.length > 0) {
      const { error: insertError } = await supabase
        .from("form_fields")
        .insert(formFields.map(field => ({
          ...field,
          agent_id: templateId
        })));
        
      if (insertError) throw insertError;
    }
    
    return { error: null };
  } catch (error: any) {
    console.error("Error saving template form fields:", error);
    return { error };
  }
};
