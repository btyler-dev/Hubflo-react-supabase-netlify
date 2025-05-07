import { supabase } from "@/integrations/supabase/client";

export type ExtractedConversationData = {
  extractedFields: Record<string, string>;
  storedValues: Array<Record<string, unknown>>;
  summary: string;
  entities?: {
    people: string[];
    organizations: string[];
    locations: string[];
    dates_times: string[];
    contact_info: string[];
    products_services: string[];
    amounts: string[];
    [key: string]: string[];
  };
  classification?: {
    intent: 'INQUIRY' | 'SALES_LEAD' | 'SUPPORT' | 'COMPLAINT' | 'FEEDBACK' | 'CONSULTATION' | 'SCHEDULING' | 'OTHER';
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
  };
};

export interface FormFieldValue {
  id: string;
  value: string;
  title: string;
}

export interface ConversationDetailsResult {
  conversation: any;
  fieldValues: Record<string, FormFieldValue>;
  metadata: Record<string, any>;
}

export const useDataFetching = () => {
  const fetchOrganizationData = async (organizationId: string) => {
    let rules = [];
    let knowledgeItems = [];

    if (!organizationId) {
      console.warn(
        "No organization ID available, skipping rules and knowledge fetch"
      );
      return { rules, knowledgeItems };
    }

    console.log(
      `Attempting to fetch rules and knowledge for organization: ${organizationId}`
    );

    try {
      // Fetch rules
      const { data: rulesData, error: rulesError } = await supabase
        .from("rules")
        .select("*")
        .eq("organization_id", organizationId);

      if (rulesError) {
        console.error("Error fetching rules:", rulesError);
      } else if (rulesData) {
        rules = rulesData;
        console.log(`Fetched ${rules.length} rules for organization`);
      } else {
        console.log("No rules data returned from the query");
      }
    } catch (rulesFetchError) {
      console.error("Exception during rules fetch:", rulesFetchError);
    }

    try {
      // Fetch knowledge items
      const { data: knowledgeData, error: knowledgeError } = await supabase
        .from("knowledge_items")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("is_active", true);

      if (knowledgeError) {
        console.error("Error fetching knowledge items:", knowledgeError);
      } else if (knowledgeData) {
        knowledgeItems = knowledgeData;
        console.log(
          `Fetched ${knowledgeItems.length} knowledge items for organization`
        );
      } else {
        console.log("No knowledge data returned from the query");
      }
    } catch (knowledgeFetchError) {
      console.error("Exception during knowledge fetch:", knowledgeFetchError);
    }

    return { rules, knowledgeItems };
  };

  const extractFormFields = async (conversationId: string, agentId: string): Promise<{
    success: boolean;
    data?: ExtractedConversationData;
    error?: any;
  }> => {
    try {
      console.log(
        "Calling extract-form-fields function for conversation:",
        conversationId
      );

      const { data, error } = await supabase.functions.invoke(
        "extract-form-fields",
        {
          body: {
            conversationId,
            agentId,
            format: "json_object",
          },
        }
      );

      if (error) {
        console.error("Error calling extract-form-fields function:", error);
        return { success: false, error };
      }

      // Enhanced result handling with improved type safety
      const extractionData = data as ExtractedConversationData;
      
      console.log("Form fields extraction successful");
      console.log(`- Fields extracted: ${Object.keys(extractionData.extractedFields || {}).length}`);
      console.log(`- Summary generated: ${extractionData.summary ? 'Yes' : 'No'}`);
      
      if (extractionData.entities) {
        console.log("- Entities extracted:");
        Object.entries(extractionData.entities).forEach(([type, values]) => {
          if (values.length > 0) {
            console.log(`  - ${type}: ${values.length} found`);
          }
        });
      }
      
      if (extractionData.classification) {
        console.log(`- Conversation classified as ${extractionData.classification.intent} with ${extractionData.classification.priority} priority`);
      }

      return { success: true, data: extractionData };
    } catch (err) {
      console.error("Exception calling extract-form-fields function:", err);
      return { success: false, error: err };
    }
  };
  
  const getConversationDetails = async (conversationId: string): Promise<{
    success: boolean;
    data?: ConversationDetailsResult;
    error?: any;
  }> => {
    try {
      if (!conversationId) {
        return { success: false, error: "Missing conversation ID" };
      }
      
      // Fetch the conversation with metadata
      const { data, error } = await supabase
        .from("conversations")
        .select("*, messages(*)")
        .eq("id", conversationId)
        .single();
        
      if (error) {
        console.error("Error fetching conversation details:", error);
        return { success: false, error };
      }
      
      // Fetch related form field values
      const { data: fieldValues, error: fieldError } = await supabase
        .from("conversation_field_values")
        .select(`
          id,
          value,
          field_id,
          form_fields(title)
        `)
        .eq("conversation_id", conversationId);
        
      if (fieldError) {
        console.error("Error fetching field values:", fieldError);
      }
      
      const formattedValues = (fieldValues || []).reduce<Record<string, FormFieldValue>>((acc, field) => {
        acc[field.field_id] = {
          id: field.id,
          value: field.value,
          title: field.form_fields?.title || "Unknown Field",
        };
        return acc;
      }, {});
      
      return { 
        success: true, 
        data: {
          conversation: data,
          fieldValues: formattedValues,
          metadata: (data as any)?.metadata || {},
        } 
      };
    } catch (err) {
      console.error("Exception fetching conversation details:", err);
      return { success: false, error: err };
    }
  };

  return {
    fetchOrganizationData,
    extractFormFields,
    getConversationDetails,
  };
};
