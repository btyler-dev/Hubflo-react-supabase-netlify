import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

const PublicAgentAPI = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    const fetchAgentDetails = async () => {
      try {
        if (!publicId) {
          console.error("PublicAgentAPI: Missing publicId parameter in URL");
          sendJsonResponse({ error: "No agent ID provided" }, 400);
          return;
        }
        
        console.log("Fetching agent with public_id:", publicId);
        
        // Fetch agent data using Edge Function instead of direct DB query
        const { data, error } = await supabase.functions.invoke('get-public-agent', {
          body: { publicId }
        });

        if (error) {
          console.error("Error from get-public-agent function:", error);
          sendJsonResponse({ 
            error: "Failed to fetch agent details", 
            details: error.message 
          }, 500);
          return;
        }

        if (!data || !data.agent) {
          console.error("Invalid response from get-public-agent:", data);
          sendJsonResponse({ 
            error: "Agent not found or inactive", 
            publicId 
          }, 404);
          return;
        }
        
        console.log("Found agent:", data.agent.title);
        sendJsonResponse(data, 200);
      } catch (error: any) {
        console.error("Error in fetchAgentDetails:", error);
        sendJsonResponse({ 
          error: error.message || "Failed to fetch agent details",
          timestamp: new Date().toISOString(),
          agentId: publicId 
        }, 500);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAgentDetails();
  }, [publicId]);
  
  // Helper function to send JSON responses
  const sendJsonResponse = (data: any, status: number = 200) => {
    // Set proper JSON headers
    document.head.innerHTML = '<meta charset="UTF-8">';
    
    // Set response content type for proper JSON parsing
    const contentTypeTag = document.createElement('meta');
    contentTypeTag.httpEquiv = 'Content-Type';
    contentTypeTag.content = 'application/json';
    document.head.appendChild(contentTypeTag);
    
    // Create a pre element to contain the JSON
    const pre = document.createElement('pre');
    pre.textContent = JSON.stringify(data, null, 2);
    
    // Clear body and append JSON content
    document.body.innerHTML = '';
    document.body.appendChild(pre);
    
    // Hide the pre element visually but keep it accessible to scripts
    pre.style.position = 'absolute';
    pre.style.left = '-9999px';
    
    // Add a script to make it easier for external scripts to parse
    const script = document.createElement('script');
    script.textContent = `
      window.agentData = ${JSON.stringify(data)};
      document.title = '${status === 200 ? (data.agent?.title || 'Agent') : 'Error'} API';
    `;
    document.body.appendChild(script);
  };
  
  // This page only serves JSON data and doesn't render UI
  return null;
};

export default PublicAgentAPI;
