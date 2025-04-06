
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

/**
 * Creates a new template agent
 */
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

/**
 * Creates a default law template if none exists
 */
export const createDefaultLawTemplate = async (organizationId: string, userId: string) => {
  try {
    // Check if a law template already exists
    const { data: existingTemplates } = await supabase
      .from("agents")
      .select("id")
      .eq("is_template", true)
      .eq("category", "Law")
      .maybeSingle();
      
    if (existingTemplates) {
      console.log("Law template already exists");
      return { data: existingTemplates };
    }
  
    const defaultTemplate = {
      title: "General Law Practice",
      description: "A general law practice agent that can assist with basic legal inquiries and client intake.",
      agent_name: "Legal Assistant",
      welcome_message: "Welcome to our legal practice. How can I assist you today?",
      category: "Law",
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

/**
 * Creates a CPA firm lead generation template
 */
export const createCPALeadGenTemplate = async (organizationId: string, userId: string) => {
  try {
    // Check if the template already exists to avoid duplicates
    const { data: existingTemplate } = await supabase
      .from("agents")
      .select("id")
      .eq("is_template", true)
      .eq("title", "Lead Generation - CPA firms")
      .maybeSingle();
      
    if (existingTemplate) {
      console.log("CPA template already exists, returning existing template");
      return { data: existingTemplate };
    }
  
    // First create the agent template
    const cpaTemplate = {
      title: "Lead Generation - CPA firms",
      description: "2x the conversion rate on your website",
      agent_name: "Mike",
      welcome_message: "Welcome! Let's see how we can help you best. I'll ask you a few quick questions so our team can get in touch and prepare for your intro call.",
      category: "CPA/Tax firms",
      is_template: true,
      organization_id: organizationId,
      created_by: userId,
      public_id: crypto.randomUUID(),
      is_active: true,
      thank_you_message: "Thank you! We've got what we need for now. Our team will follow up shortly to schedule your intro call. Looking forward to speaking with you!",
      conversation_starters: [
        "Request a consultation",
        "I have a question",
        "I'm an existing client"
      ],
      instructions: "You are a helpful assistant working for a CPA firm. Your main objective is to guide new leads step by step through the provided intake questions, in a friendly and conversational way.\n\nBy default, your goal is to take the client through the intake form fields above. If the client goes off track, answer their question if possible (within the allowed guidelines), then gently bring them back to the flow if it makes sense.\n\nYour mission is to convert as many leads as possible — be reactive to what the client shares, ask clarifying questions if something seems unclear, and avoid sounding like a rigid form. For example:\n- If a phone number looks invalid, ask them to confirm or correct it.\n- If a date doesn't make sense (e.g. a deadline in the past), ask them if they're sure.\n\nAlways keep the conversation light and easy to follow. Never ask more than one key question per message to avoid overwhelming the client.\n\nAvoid requesting documents or asking the user to upload files. If they mention documents, acknowledge it and let them know they can share that later during the call.",
      restrictions: "Don't provide tax advice or legal guidance.\nDon't generate estimates or quote pricing unless provided.\nIf unsure, let them know that a team member will be able to answer their questions during a call."
    };
    
    const { data: templateData, error } = await supabase
      .from("agents")
      .insert(cpaTemplate)
      .select("*")
      .single();
    
    if (error) {
      console.error("Error creating CPA lead gen template:", error);
      return { error };
    }
    
    console.log("CPA template created successfully:", templateData);
    
    // Now create form fields for this template
    const formFields = [
      {
        agent_id: templateData.id,
        title: "Phone Number",
        field_key: "phone_number",
        description: "So we can reach you directly",
        is_required: true,
        position: 1
      },
      {
        agent_id: templateData.id,
        title: "Address",
        field_key: "address",
        is_required: false,
        position: 2
      },
      {
        agent_id: templateData.id,
        title: "Business Name",
        field_key: "business_name",
        is_required: false,
        position: 3
      },
      {
        agent_id: templateData.id,
        title: "Service Type",
        field_key: "service_type",
        description: "To tailor our support",
        options: ["Business", "Personal"],
        is_required: true,
        position: 4
      },
      {
        agent_id: templateData.id,
        title: "Help Type",
        field_key: "help_type",
        description: "What type of help do you need?",
        options: ["Tax return", "Bookkeeping", "Payroll", "IRS Notice", "Other"],
        is_required: true,
        position: 5
      },
      {
        agent_id: templateData.id,
        title: "Contact Method",
        field_key: "contact_method",
        description: "Choose what works for you",
        options: ["Phone", "Email", "Video Call"],
        is_required: true,
        position: 6
      },
      {
        agent_id: templateData.id,
        title: "Deadline",
        field_key: "deadline",
        description: "Is there a deadline or urgency we should know about?",
        is_required: false,
        position: 7
      }
    ];
    
    const { error: fieldsError } = await supabase
      .from("form_fields")
      .insert(formFields);
    
    if (fieldsError) {
      console.error("Error creating CPA template form fields:", fieldsError);
      // Continue anyway as the template was created
    } else {
      console.log("CPA template form fields created successfully");
    }
    
    return { data: templateData };
  } catch (error: any) {
    console.error("Error creating CPA lead gen template:", error);
    return { error };
  }
};

/**
 * Creates a real estate agent template
 */
export const createRealEstateTemplate = async (organizationId: string, userId: string) => {
  try {
    // Check if the template already exists to avoid duplicates
    const { data: existingTemplate } = await supabase
      .from("agents")
      .select("id")
      .eq("is_template", true)
      .eq("category", "Real Estate")
      .eq("title", "Property Inquiry Assistant")
      .maybeSingle();
      
    if (existingTemplate) {
      console.log("Real Estate template already exists");
      return { data: existingTemplate };
    }
  
    // Create template
    const realEstateTemplate = {
      title: "Property Inquiry Assistant",
      description: "Automates handling property inquiries and scheduling viewings",
      agent_name: "HomeHelper",
      welcome_message: "Hi there! I'm your real estate assistant. I'd be happy to help with your property search or answer questions about our listings. What are you looking for today?",
      category: "Real Estate",
      is_template: true,
      organization_id: organizationId,
      created_by: userId,
      public_id: crypto.randomUUID(),
      is_active: true,
      thank_you_message: "Great! I've got all your information. One of our agents will reach out to you shortly to schedule a viewing or discuss your requirements in more detail.",
      conversation_starters: [
        "I'm looking for a new home",
        "Do you have properties in [area]?",
        "What's the market like right now?"
      ],
      instructions: "You are a real estate agency's virtual assistant. Help prospective clients learn about properties, collect their information, and connect them with human agents. Be knowledgeable about real estate terminology but keep your language accessible. Ask qualifying questions to understand their timeline and needs."
    };
    
    const { data: templateData, error } = await supabase
      .from("agents")
      .insert(realEstateTemplate)
      .select("*")
      .single();
    
    if (error) {
      console.error("Error creating real estate template:", error);
      return { error };
    }
    
    // Create form fields
    const formFields = [
      {
        agent_id: templateData.id,
        title: "Name",
        field_key: "full_name",
        is_required: true,
        position: 1
      },
      {
        agent_id: templateData.id,
        title: "Phone",
        field_key: "phone",
        description: "Best number to reach you",
        is_required: true,
        position: 2
      },
      {
        agent_id: templateData.id,
        title: "Email",
        field_key: "email",
        is_required: true,
        position: 3
      },
      {
        agent_id: templateData.id,
        title: "Property Type",
        field_key: "property_type",
        description: "What type of property are you interested in?",
        options: ["House", "Apartment", "Condo", "Land", "Commercial"],
        is_required: true,
        position: 4
      },
      {
        agent_id: templateData.id,
        title: "Budget Range",
        field_key: "budget_range",
        options: ["Under $200k", "$200k-$350k", "$350k-$500k", "$500k-$750k", "$750k-$1M", "Over $1M"],
        is_required: true,
        position: 5
      },
      {
        agent_id: templateData.id,
        title: "Timeline",
        field_key: "timeline",
        description: "When are you looking to move?",
        options: ["ASAP", "1-3 months", "3-6 months", "6+ months", "Just browsing"],
        is_required: true,
        position: 6
      },
      {
        agent_id: templateData.id,
        title: "Preferred Areas",
        field_key: "preferred_areas",
        description: "Which neighborhoods or areas are you interested in?",
        is_required: false,
        position: 7
      }
    ];
    
    const { error: fieldsError } = await supabase
      .from("form_fields")
      .insert(formFields);
    
    if (fieldsError) {
      console.error("Error creating real estate template form fields:", fieldsError);
    }
    
    return { data: templateData };
  } catch (error: any) {
    console.error("Error creating real estate template:", error);
    return { error };
  }
};
