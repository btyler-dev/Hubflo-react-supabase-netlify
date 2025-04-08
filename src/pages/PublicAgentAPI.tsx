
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
        
        // Call the Edge Function to get agent details with additional logging
        console.log("PublicAgentAPI: Invoking Edge Function with payload:", { publicId });
        
        const { data, error } = await supabase.functions.invoke('get-public-agent', {
          body: { publicId }
        });
        
        if (error) {
          console.error("Error from Edge Function:", error);
          sendJsonResponse({ error: "Agent not found or inactive", details: error.message }, 404);
          return;
        }

        if (!data || !data.agent) {
          console.error("Invalid response from Edge Function:", data);
          sendJsonResponse({ error: "Agent not found or inactive" }, 404);
          return;
        }
        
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
    // Set CORS headers for browser-based API access
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };

    // Instead of trying to set document.contentType directly,
    // we'll use meta tags to indicate the content type and CORS headers
    const head = document.head || document.getElementsByTagName('head')[0];
    
    // Remove any existing meta tags
    const existingMetas = document.querySelectorAll('meta[http-equiv]');
    existingMetas.forEach(meta => meta.remove());
    
    // Add content-type meta tag
    const contentTypeMeta = document.createElement('meta');
    contentTypeMeta.setAttribute('http-equiv', 'Content-Type');
    contentTypeMeta.setAttribute('content', 'application/json');
    head.appendChild(contentTypeMeta);
    
    // Add CORS meta tags
    Object.entries(corsHeaders).forEach(([header, value]) => {
      if (header !== "Content-Type") { // Already added above
        const meta = document.createElement('meta');
        meta.setAttribute('http-equiv', header);
        meta.setAttribute('content', value);
        head.appendChild(meta);
      }
    });
    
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
