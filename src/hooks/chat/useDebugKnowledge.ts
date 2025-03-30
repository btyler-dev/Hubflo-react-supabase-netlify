
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useDebugKnowledge = (organizationId: string | undefined) => {
  const [rules, setRules] = useState<any[]>([]);
  const [knowledgeItems, setKnowledgeItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!organizationId) {
        console.log("No organization ID provided for debug");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        console.log(`Debug: Fetching rules for organization ${organizationId}`);
        // Fetch rules
        const { data: rulesData, error: rulesError } = await supabase
          .from('rules')
          .select('*')
          .eq('organization_id', organizationId);
          
        if (rulesError) {
          console.error("Debug: Error fetching rules:", rulesError);
          setError(`Rules error: ${rulesError.message}`);
        } else {
          console.log(`Debug: Successfully fetched ${rulesData?.length || 0} rules`);
          setRules(rulesData || []);
        }
        
        // Fetch knowledge items
        console.log(`Debug: Fetching knowledge items for organization ${organizationId}`);
        const { data: knowledgeData, error: knowledgeError } = await supabase
          .from('knowledge_items')
          .select('*')
          .eq('organization_id', organizationId)
          .eq('is_active', true);
          
        if (knowledgeError) {
          console.error("Debug: Error fetching knowledge items:", knowledgeError);
          setError(error => `${error ? error + ', ' : ''}Knowledge error: ${knowledgeError.message}`);
        } else {
          console.log(`Debug: Successfully fetched ${knowledgeData?.length || 0} knowledge items`);
          setKnowledgeItems(knowledgeData || []);
        }
      } catch (err: any) {
        console.error("Debug: Unexpected error:", err);
        setError(`Unexpected error: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [organizationId]);

  return {
    rules,
    knowledgeItems,
    loading,
    error,
    rulesCount: rules.length,
    knowledgeCount: knowledgeItems.length
  };
};
