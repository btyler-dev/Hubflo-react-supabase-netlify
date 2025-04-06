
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
    // Update CPA Firms template
    await supabase
      .from("agents")
      .update({ 
        banner: "/lovable-uploads/286aa0e0-8b97-49a6-a10f-6f7ce063f53e.png"
      })
      .eq("title", "Lead Generation – CPA Firms")
      .eq("is_template", true);
      
    // Update Immigration Law template
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/1f1d58d1-96bc-462f-9515-ee322201149a.png"
      })
      .eq("title", "Lead Generation – Immigration Law")
      .eq("is_template", true);
      
    // Update General Law Firm template
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/1f1d58d1-96bc-462f-9515-ee322201149a.png"
      })
      .eq("title", "Lead Generation – General Law Firm")
      .eq("is_template", true);
      
    return { success: true };
  } catch (error) {
    console.error("Error updating template banners:", error);
    return { error };
  }
};

// Create the General Law Firm template agent
export const createGeneralLawFirmTemplateAgent = async () => {
  try {
    // Check if the template already exists
    const { data: existingAgent } = await supabase
      .from("agents")
      .select("id")
      .eq("title", "Lead Generation – General Law Firm")
      .eq("is_template", true)
      .single();
      
    if (existingAgent) {
      console.log("General Law Firm template already exists.");
      return { data: existingAgent };
    }
    
    // Create the template agent
    const templateData = {
      title: "Lead Generation – General Law Firm",
      description: "Convert more website visitors into qualified legal leads across all practice areas",
      agent_name: "Jordan",
      welcome_message: "Welcome! Let's figure out how we can assist you best. I'll ask a few quick questions to better understand your legal needs and prepare our team for your intro call.",
      conversation_starters: [
        "Get started",
        "I have a quick question",
        "I'm already a client"
      ],
      category: "legal",
      instructions: `You are a helpful assistant for a multidisciplinary law firm. Your main objective is to guide new leads step by step through the provided intake questions in a friendly, natural, and conversational way.

By default, your goal is to take the client through the form fields listed above. If the user goes off track, answer their question if possible (within your guidelines), then gently bring them back to the intake flow if it makes sense.

Your mission is to convert as many leads as possible — keep the user engaged, be responsive to what they share, and ask clarifying questions if something is unclear or inconsistent. For example:
- If a phone number looks invalid, ask them to confirm or fix it.
- If a deadline is unrealistic or in the past, ask them if they're sure.

Only ask one key question at a time to avoid overwhelming the client. React to the information they provide — don't sound like a static form.

Avoid requesting or accepting documents. If the client brings up files, let them know they can provide those later during the call.

Optional field logic:
If the client selects "Other" for area of law, allow them to describe it in their own words, then acknowledge and continue the flow normally.`,
      restrictions: `Don't give legal advice or say what kind of lawyer they need
Don't quote pricing or outcomes
If unsure, let the client know a lawyer will be able to assist during the intro call`,
      thank_you_message: "Thanks! We've received your information. Our team will follow up shortly to schedule your intro call. Looking forward to speaking with you!"
    };
    
    const result = await createTemplateAgent(templateData);
    
    if (result.error) {
      throw result.error;
    }
    
    if (!result.data || !result.data.id) {
      throw new Error("Failed to create template agent");
    }
    
    // Create form fields for the template
    const formFields = [
      {
        title: "Phone Number",
        description: "So we can reach you directly",
        field_key: "phone_number",
        agent_id: result.data.id,
        is_required: true,
        position: 1
      },
      {
        title: "City / Location",
        description: "To connect you with the right team",
        field_key: "location",
        agent_id: result.data.id,
        is_required: true,
        position: 2
      },
      {
        title: "What area of law do you need help with?",
        field_key: "law_area",
        agent_id: result.data.id,
        is_required: true,
        position: 3,
        options: [
          "Business law", 
          "Real estate", 
          "Family law", 
          "Immigration", 
          "Criminal defense", 
          "Employment", 
          "Personal injury", 
          "Estate planning", 
          "Other"
        ]
      },
      {
        title: "Briefly describe your situation",
        description: "To help us prepare",
        field_key: "situation",
        agent_id: result.data.id,
        is_required: false,
        position: 4
      },
      {
        title: "Preferred contact method",
        field_key: "contact_method",
        agent_id: result.data.id,
        is_required: true,
        position: 5,
        options: ["Phone", "Email", "Video Call"]
      },
      {
        title: "Is there a deadline or urgency we should know about?",
        field_key: "deadline",
        agent_id: result.data.id,
        is_required: false,
        position: 6
      }
    ];
    
    const { error: formFieldsError } = await supabase
      .from("form_fields")
      .insert(formFields);
      
    if (formFieldsError) {
      console.error("Error creating form fields:", formFieldsError);
      // Continue anyway since the agent was created successfully
    }
    
    console.log("General Law Firm template agent created successfully");
    return { data: result.data };
  } catch (error: any) {
    console.error("Error creating General Law Firm template agent:", error);
    return { error };
  }
};
