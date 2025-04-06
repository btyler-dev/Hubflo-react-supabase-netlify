
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

const PublicAgentAPI = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    const fetchAgentDetails = async () => {
      try {
        console.log("PublicAgentAPI: Received publicId parameter:", publicId);
        
        if (!publicId) {
          console.error("PublicAgentAPI: Missing publicId parameter in URL");
          throw new Error("No agent ID provided");
        }
        
        console.log("Fetching agent with public_id:", publicId);
        
        // Fetch agent data
        const { data: agentData, error: agentError } = await supabase
          .from("agents")
          .select("*, organization_id")
          .eq("public_id", publicId)
          .eq("is_active", true)
          .maybeSingle();
          
        if (agentError) {
          console.error("Error fetching agent:", agentError);
          throw new Error("Failed to fetch agent details");
        }
        
        if (!agentData) {
          console.error("No agent found with public_id:", publicId);
          throw new Error("Agent not found or inactive");
        }
        
        console.log("Found agent:", agentData);
        
        let organizationData = null;
        
        // Fetch organization data if available
        if (agentData.organization_id) {
          try {
            console.log("Fetching organization with ID:", agentData.organization_id);
            const { data: orgData, error: orgError } = await supabase
              .rpc('get_organization_by_id', { org_id: agentData.organization_id });
              
            if (orgError) {
              console.error("Error fetching organization:", orgError);
              // Continue without organization data
            } else if (orgData && orgData.length > 0) {
              console.log("Found organization:", orgData[0]);
              organizationData = orgData[0];
            } else {
              console.warn("Organization not found for id:", agentData.organization_id);
            }
          } catch (orgErr) {
            console.error("Exception fetching organization:", orgErr);
          }
        }
        
        // Return the data as JSON
        const responseData = {
          agent: agentData,
          organization: organizationData
        };
        
        // Set proper content type for JSON
        document.head.innerHTML = '<meta charset="UTF-8"><title>' + (agentData.title || 'Agent') + ' API</title>';

        // Set response headers for better viewing
        document.body.innerHTML = JSON.stringify(responseData, null, 2);
        document.body.style.fontFamily = 'monospace';
        document.body.style.whiteSpace = 'pre';
        document.body.style.padding = '20px';
        document.body.style.margin = '0';
        document.body.style.backgroundColor = '#f7f7f7';
      } catch (error: any) {
        console.error("Error fetching agent details:", error);
        document.head.innerHTML = '<meta charset="UTF-8"><title>Error</title>';
        document.body.innerHTML = JSON.stringify(
          { 
            error: error.message || "Failed to fetch agent details",
            timestamp: new Date().toISOString(),
            agentId: publicId 
          }, 
          null, 2
        );
        document.body.style.fontFamily = 'monospace';
        document.body.style.whiteSpace = 'pre';
        document.body.style.padding = '20px';
        document.body.style.margin = '0';
        document.body.style.backgroundColor = '#fff0f0';
        document.body.style.color = '#cc0000';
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
