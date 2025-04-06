
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

interface PublicAgentAPIProps {
  onData: (data: any) => void;
  onError?: (error: any) => void;
}

const PublicAgentAPI: React.FC<PublicAgentAPIProps> = ({ onData, onError }) => {
  const { publicId } = useParams<{ publicId: string }>();
  
  useEffect(() => {
    const fetchAgentDetails = async () => {
      try {
        console.log("Component PublicAgentAPI: Received publicId parameter:", publicId);
        
        if (!publicId) {
          const error = { message: "No agent ID provided" };
          console.error("Component PublicAgentAPI: Missing publicId parameter in URL");
          if (onError) onError(error);
          onData({ error });
          return;
        }
        
        console.log("Fetching agent with public_id:", publicId);
        
        // Fetch agent data using Edge Function instead of direct DB query
        const { data, error } = await supabase.functions.invoke('get-public-agent', {
          body: { publicId }
        });

        if (error) {
          console.error("Error from get-public-agent function:", error);
          const errorData = { message: error.message || "Failed to fetch agent details" };
          if (onError) onError(errorData);
          onData({ error: errorData });
          return;
        }

        if (!data || !data.agent) {
          console.error("Invalid response from get-public-agent:", data);
          const errorData = { message: "Agent not found or inactive" };
          if (onError) onError(errorData);
          onData({ error: errorData });
          return;
        }

        console.log("Retrieved agent data:", data);
        onData(data);
      } catch (error: any) {
        console.error("Error in fetchAgentDetails:", error);
        const errorData = { message: error.message || "Failed to fetch agent details" };
        if (onError) onError(errorData);
        onData({ error: errorData });
      }
    };
    
    fetchAgentDetails();
  }, [publicId, onData, onError]);
  
  return null; // This component doesn't render anything
};

export default PublicAgentAPI;
