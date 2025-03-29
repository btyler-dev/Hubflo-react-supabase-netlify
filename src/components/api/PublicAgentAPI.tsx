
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
        
        // Return the data
        onData({
          agent: agentData,
          organization: organizationData
        });
      } catch (error) {
        onData({ error: "Failed to fetch agent details" });
      }
    };
    
    fetchAgentDetails();
  }, [publicId, onData]);
  
  return null; // This component doesn't render anything
};

export default PublicAgentAPI;
