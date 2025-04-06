
import { supabase } from "@/integrations/supabase/client";

// Function to fetch all template agents
export const fetchTemplateAgents = async () => {
  try {
    console.log("Fetching template agents");
    const { data, error } = await supabase
      .from("agents")
      .select("*")
      .eq("is_template", true)
      .order("title");
    
    console.log("Template agents fetched:", data);
      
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
    console.log("Creating agent from template:", template);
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

    console.log(`Template ID identified as: ${templateId}`);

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

    if (error) {
      console.error("Error creating agent:", error);
      throw error;
    }
    
    console.log("New agent created:", data);
    
    // Copy form fields from the template
    if (templateId) {
      console.log(`Attempting to copy form fields from template: ${templateId}`);
      
      // First check if there are any form fields to copy
      const { data: formFields, error: fieldsError } = await supabase
        .from("form_fields")
        .select("*")
        .eq("agent_id", templateId);
        
      if (fieldsError) {
        console.error("Error fetching form fields:", fieldsError);
        throw fieldsError;
      }
      
      console.log(`Template form fields found: ${formFields?.length || 0}`);
      console.log("Form fields data:", formFields);
      
      if (formFields && formFields.length > 0) {
        // Prepare form fields for insertion
        const newFormFields = formFields.map(field => ({
          title: field.title,
          field_key: field.field_key,
          is_required: field.is_required,
          position: field.position,
          agent_id: data.id
        }));
        
        console.log("Preparing to insert form fields for new agent:", newFormFields);
        
        // Insert form fields for the new agent
        const { error: insertError } = await supabase
          .from("form_fields")
          .insert(newFormFields);
          
        if (insertError) {
          console.error("Error inserting form fields:", insertError);
          throw insertError;
        }
        
        console.log(`Form fields copied successfully: ${newFormFields.length}`);
      } else {
        console.log("No form fields to copy from template");
        
        if (template.category === "law") {
          // If it's a law template with no form fields, let's create default ones
          console.log("Creating default law form fields");
          await createDefaultFormFieldsForLaw(data.id);
        }
      }
    } else {
      console.log("No template ID provided, form fields will not be copied");
    }

    return { data, error: null };
  } catch (error: any) {
    console.error("Error creating agent from template:", error);
    return { data: null, error };
  }
};

// Helper function to create default form fields for law templates
const createDefaultFormFieldsForLaw = async (agentId: string) => {
  try {
    const formFields = [
      { title: "Full Name", field_key: "full_name", is_required: true, position: 1 },
      { title: "Email Address", field_key: "email", is_required: true, position: 2 },
      { title: "Phone Number", field_key: "phone", is_required: false, position: 3 },
      { title: "Case Type", field_key: "case_type", is_required: true, position: 4 },
      { title: "Case Description", field_key: "case_description", is_required: true, position: 5 }
    ];
    
    const fieldsWithAgentId = formFields.map(field => ({
      ...field,
      agent_id: agentId
    }));
    
    console.log("Creating default form fields for law agent:", fieldsWithAgentId);
    
    const { error } = await supabase
      .from("form_fields")
      .insert(fieldsWithAgentId);
    
    if (error) {
      console.error("Error creating default form fields:", error);
      throw error;
    }
    
    console.log("Default form fields created successfully");
  } catch (error) {
    console.error("Error creating default form fields:", error);
    throw error;
  }
};

// Function to create a new template agent (admin only)
export const createTemplateAgent = async (templateData: any) => {
  try {
    console.log("Creating template agent:", templateData);
    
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
    
    console.log("Template agent created:", data);
    return { data, error: null };
  } catch (error: any) {
    console.error("Error creating template agent:", error);
    return { data: null, error };
  }
};

// Function to create a default law practice template
export const createDefaultLawTemplate = async (organizationId: string, userId: string) => {
  try {
    console.log("Creating default law template for org:", organizationId, "user:", userId);
    
    // Check if we already have a law template
    const { data: existingTemplates } = await supabase
      .from("agents")
      .select("*")
      .eq("is_template", true)
      .eq("category", "law")
      .limit(1);
    
    if (existingTemplates && existingTemplates.length > 0) {
      console.log("Law template already exists:", existingTemplates[0].id);
      return { data: existingTemplates[0], error: null };
    }

    // Create the default law template
    const { data, error } = await supabase
      .from("agents")
      .insert({
        title: "General Law Practice Bot",
        description: "Solo/multi-discipline law firms - Intake for multiple case types, basic legal FAQs, doc requests",
        agent_name: "Law Bot",
        is_template: true,
        category: "law",
        organization_id: organizationId,
        created_by: userId,
        is_active: true,
        welcome_message: "Hello, I'm the Law Practice Bot. How can I assist you with your legal inquiry today?"
      })
      .select()
      .single();

    if (error) throw error;
    
    // Create default form fields for the law template
    const formFields = [
      { title: "Full Name", field_key: "full_name", is_required: true, position: 1 },
      { title: "Email Address", field_key: "email", is_required: true, position: 2 },
      { title: "Phone Number", field_key: "phone", is_required: false, position: 3 },
      { title: "Case Type", field_key: "case_type", is_required: true, position: 4 },
      { title: "Case Description", field_key: "case_description", is_required: true, position: 5 }
    ];
    
    const fieldsWithAgentId = formFields.map(field => ({
      ...field,
      agent_id: data.id
    }));
    
    const { error: fieldsError } = await supabase
      .from("form_fields")
      .insert(fieldsWithAgentId);
    
    if (fieldsError) throw fieldsError;
    
    console.log("Default law template created with ID:", data.id);
    return { data, error: null };
  } catch (error: any) {
    console.error("Error creating default law template:", error);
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
