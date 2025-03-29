
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

const PublicAgentAPI = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    const fetchAgentDetails = async () => {
      try {
        // Fetch agent data
        const { data: agentData, error: agentError } = await supabase
          .from("agents")
          .select("*, organization_id")
          .eq("public_id", publicId)
          .eq("is_active", true)
          .maybeSingle();
          
        if (agentError || !agentData) {
          throw new Error("Agent not found or inactive");
        }
        
        let organizationData = null;
        
        // Fetch organization data if available
        if (agentData.organization_id) {
          const { data: orgData, error: orgError } = await supabase
            .rpc('get_organization_by_id', { org_id: agentData.organization_id });
            
          if (!orgError && orgData && orgData.length > 0) {
            organizationData = orgData[0];
          }
        }
        
        // Return the data as JSON
        const responseData = {
          agent: agentData,
          organization: organizationData
        };
        
        // Set response headers
        document.title = "Agent API";
        document.body.innerHTML = JSON.stringify(responseData);
        document.body.style.fontFamily = 'monospace';
        document.body.style.whiteSpace = 'pre';
      } catch (error) {
        document.title = "Error";
        document.body.innerHTML = JSON.stringify({ error: "Failed to fetch agent details" });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAgentDetails();
  }, [publicId]);
  
  // This page only serves JSON data
  return null;
};

export default PublicAgentAPI;
