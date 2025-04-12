
import { supabase } from '@/integrations/supabase/client';

export const useDataFetching = () => {
  const fetchOrganizationData = async (organizationId: string) => {
    let rules = [];
    let knowledgeItems = [];
    
    if (!organizationId) {
      console.warn("No organization ID available, skipping rules and knowledge fetch");
      return { rules, knowledgeItems };
    }
    
    console.log(`Attempting to fetch rules and knowledge for organization: ${organizationId}`);
    
    try {
      // Fetch rules
      const { data: rulesData, error: rulesError } = await supabase
        .from('rules')
        .select('*')
        .eq('organization_id', organizationId);
        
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
        .from('knowledge_items')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('is_active', true);
        
      if (knowledgeError) {
        console.error("Error fetching knowledge items:", knowledgeError);
      } else if (knowledgeData) {
        knowledgeItems = knowledgeData;
        console.log(`Fetched ${knowledgeItems.length} knowledge items for organization`);
      } else {
        console.log("No knowledge data returned from the query");
      }
    } catch (knowledgeFetchError) {
      console.error("Exception during knowledge fetch:", knowledgeFetchError);
    }
    
    return { rules, knowledgeItems };
  };
  
  const extractFormFields = async (conversationId: string, agentId: string) => {
    try {
      console.log("Calling extract-form-fields function for conversation:", conversationId);
      
      // Fix: Changed the format parameter from 'json' to 'json_object' to match OpenAI's API requirements
      const { data, error } = await supabase.functions.invoke('extract-form-fields', {
        body: {
          conversationId,
          agentId,
          format: 'json_object' // Changed from 'json' to 'json_object'
        }
      });
      
      if (error) {
        console.error("Error calling extract-form-fields function:", error);
        return { success: false, error };
      }
      
      console.log("Form fields extraction result:", data);
      return { success: true, data };
    } catch (err) {
      console.error("Exception calling extract-form-fields function:", err);
      return { success: false, error: err };
    }
  };

  return {
    fetchOrganizationData,
    extractFormFields
  };
};
