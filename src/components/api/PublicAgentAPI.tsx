
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

interface PublicAgentAPIProps {
  onData: (data: any) => void;
}

const PublicAgentAPI: React.FC<PublicAgentAPIProps> = ({ onData }) => {
  const { publicId } = useParams<{ publicId: string }>();
  
  useEffect(() => {
    const fetchAgentDetails = async () => {
      try {
        console.log("Component PublicAgentAPI: Received publicId parameter:", publicId);
        
        if (!publicId) {
          console.error("Component PublicAgentAPI: Missing publicId parameter in URL");
          onData({ error: "No agent ID provided" });
          return;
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
          onData({ error: "Failed to fetch agent details" });
          return;
        }
        
        if (!agentData) {
          console.error("No agent found with public_id:", publicId);
          onData({ error: "Agent not found or inactive" });
          return;
        }
        
        console.log("Found agent:", agentData);
        
        let organizationData = null;
        
        // Fetch organization data if available
        if (agentData.organization_id) {
          try {
            console.log("Fetching organization with ID:", agentData.organization_id);
            // For public access, we need to use RPC (stored procedure) since regular select 
            // might be restricted by RLS policies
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
        
        // Return the data
        onData({
          agent: agentData,
          organization: organizationData
        });
      } catch (error: any) {
        console.error("Error in fetchAgentDetails:", error);
        onData({ error: error.message || "Failed to fetch agent details" });
      }
    };
    
    fetchAgentDetails();
  }, [publicId, onData]);
  
  return null; // This component doesn't render anything
};

export default PublicAgentAPI;
