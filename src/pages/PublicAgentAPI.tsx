
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

/**
 * This component serves as a JSON API endpoint for getting agent data
 * It's used by the embed.js script to get agent information
 */
const PublicAgentAPI = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [isLoaded, setIsLoaded] = useState(false);
  
  useEffect(() => {
    const fetchAndReturnData = async () => {
      if (!publicId) {
        sendJsonResponse({ error: "No agent ID provided" }, 400);
        return;
      }
      
      try {
        console.log("PublicAgentAPI: Fetching agent with public_id:", publicId);
        
        // Call the Edge Function to get agent details
        const response = await fetch(`${window.location.origin}/functions/v1/get-public-agent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ publicId })
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("Error from Edge Function:", errorText);
          sendJsonResponse({ error: "Agent not found or inactive", details: errorText }, 404);
          return;
        }
        
        const data = await response.json();
        console.log("PublicAgentAPI: Received data from Edge Function:", data);
        
        // Return the data as JSON
        sendJsonResponse(data);
      } catch (error) {
        console.error("PublicAgentAPI: Error fetching agent data:", error);
        sendJsonResponse({ error: "Failed to fetch agent data", details: String(error) }, 500);
      }
    };
    
    fetchAndReturnData();
  }, [publicId]);
  
  // Helper function to send JSON response with proper headers
  function sendJsonResponse(data: any, status = 200) {
    // Instead of trying to set document.contentType directly,
    // we'll use a meta tag to indicate the content type
    const head = document.head || document.getElementsByTagName('head')[0];
    
    // Remove any existing content-type meta tag
    const existingMeta = document.querySelector('meta[http-equiv="Content-Type"]');
    if (existingMeta) {
      existingMeta.remove();
    }
    
    // Add content-type meta tag
    const meta = document.createElement('meta');
    meta.setAttribute('http-equiv', 'Content-Type');
    meta.setAttribute('content', 'application/json');
    head.appendChild(meta);
    
    // Create a pre tag to hold the JSON
    const pre = document.createElement('pre');
    pre.textContent = JSON.stringify(data, null, 2);
    
    // Clear any existing content and append the pre tag
    document.body.innerHTML = '';
    document.body.appendChild(pre);
    
    // Set status code in window name (for debugging)
    window.name = `status-${status}`;
    
    // Set the loaded state to prevent React from continuing to render
    setIsLoaded(true);
  }
  
  // This component just returns JSON data, no UI needed
  if (!isLoaded) {
    return null; // Return nothing while loading to avoid React rendering interference
  }
  
  // The actual response has already been sent in the effect
  return null;
};

export default PublicAgentAPI;
