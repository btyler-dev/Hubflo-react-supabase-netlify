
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
        console.log("Fetching agent with public_id:", publicId);
        
        if (!publicId) {
          throw new Error("No public ID provided");
        }
        
        // Fetch agent data
        const { data: agentData, error: agentError } = await supabase
          .from("agents")
          .select("*, organization_id")
          .eq("public_id", publicId)
          .eq("is_active", true)
          .maybeSingle();
          
        if (agentError) {
          console.error("Error fetching agent:", agentError);
          throw new Error("Agent not found or inactive");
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
        onData({ error: "Failed to fetch agent details" });
      }
    };
    
    if (publicId) {
      fetchAgentDetails();
    } else {
      onData({ error: "No agent ID provided" });
    }
  }, [publicId, onData]);
  
  return null; // This component doesn't render anything
};

export default PublicAgentAPI;
