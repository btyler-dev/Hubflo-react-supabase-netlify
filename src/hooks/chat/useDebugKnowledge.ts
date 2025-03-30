
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useDebugKnowledge = (organizationId: string | undefined) => {
  const [rules, setRules] = useState<any[]>([]);
  const [knowledgeItems, setKnowledgeItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permissionChecks, setPermissionChecks] = useState<{
    rulesTableVisible: boolean;
    knowledgeTableVisible: boolean;
  }>({ rulesTableVisible: false, knowledgeTableVisible: false });

  const fetchData = useCallback(async () => {
    if (!organizationId) {
      console.log("Debug: No organization ID provided for debug");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get current user info for debugging
      const { data: { user } } = await supabase.auth.getUser();
      console.log(`Debug: Current authenticated user is ${user?.id}, email: ${user?.email}`);
      
      console.log(`Debug: Fetching rules for organization ${organizationId}`);
      
      // Check if the user can query the rules table at all
      try {
        const { data: tableCheck, error: tableCheckError } = await supabase
          .from('rules')
          .select('count(*)', { count: 'exact', head: true });
          
        setPermissionChecks(prev => ({ ...prev, rulesTableVisible: !tableCheckError }));
        
        if (tableCheckError) {
          console.error("Debug: User cannot access rules table:", tableCheckError);
        } else {
          console.log("Debug: User can access rules table");
        }
      } catch (err) {
        console.error("Debug: Error checking rules table access:", err);
      }
      
      // Fetch rules with more detailed error logging
      try {
        const { data: rulesData, error: rulesError, status: rulesStatus } = await supabase
          .from('rules')
          .select('*')
          .eq('organization_id', organizationId);
          
        if (rulesError) {
          console.error("Debug: Error fetching rules:", rulesError);
          console.error("Debug: Rules query status:", rulesStatus);
          setError(`Rules error: ${rulesError.message} (Status: ${rulesStatus})`);
        } else {
          console.log(`Debug: Successfully fetched ${rulesData?.length || 0} rules:`, rulesData);
          setRules(rulesData || []);
        }
      } catch (ruleErr: any) {
        console.error("Debug: Exception in rules fetch:", ruleErr);
        setError(`Rules exception: ${ruleErr.message}`);
      }
      
      // Check if the user can query the knowledge_items table at all
      try {
        const { data: tableCheck, error: tableCheckError } = await supabase
          .from('knowledge_items')
          .select('count(*)', { count: 'exact', head: true });
          
        setPermissionChecks(prev => ({ ...prev, knowledgeTableVisible: !tableCheckError }));
        
        if (tableCheckError) {
          console.error("Debug: User cannot access knowledge_items table:", tableCheckError);
        } else {
          console.log("Debug: User can access knowledge_items table");
        }
      } catch (err) {
        console.error("Debug: Error checking knowledge_items table access:", err);
      }
      
      // Fetch knowledge items with more detailed error logging
      try {
        console.log(`Debug: Fetching knowledge items for organization ${organizationId}`);
        const { data: knowledgeData, error: knowledgeError, status: knowledgeStatus } = await supabase
          .from('knowledge_items')
          .select('*')
          .eq('organization_id', organizationId);
          
        if (knowledgeError) {
          console.error("Debug: Error fetching knowledge items:", knowledgeError);
          console.error("Debug: Knowledge query status:", knowledgeStatus);
          setError(prevError => 
            `${prevError ? prevError + ', ' : ''}Knowledge error: ${knowledgeError.message} (Status: ${knowledgeStatus})`
          );
        } else {
          console.log(`Debug: Successfully fetched ${knowledgeData?.length || 0} knowledge items:`, knowledgeData);
          setKnowledgeItems(knowledgeData || []);
        }
      } catch (knowledgeErr: any) {
        console.error("Debug: Exception in knowledge fetch:", knowledgeErr);
        setError(prevError => 
          `${prevError ? prevError + ', ' : ''}Knowledge exception: ${knowledgeErr.message}`
        );
      }
    } catch (err: any) {
      console.error("Debug: Unexpected error in useDebugKnowledge:", err);
      setError(`Unexpected error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  // Initial data fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    rules,
    knowledgeItems,
    loading,
    error,
    rulesCount: rules.length,
    knowledgeCount: knowledgeItems.length,
    permissionChecks,
    refetch: fetchData
  };
};
