import React, { useEffect, useState } from 'react';
import { useChatContext } from '@/hooks/useChatContext';
import { Tables } from '@/types/database.types';

interface SchedulingWidgetProps {
  url?: string;
  height?: number;
  provider?: 'calendly' | 'google' | 'other';
  buttonText?: string;
}

interface SkillsScheduling {
  enabled?: boolean;
  booking_type?: string;
  scheduling_link?: string;
  instructions?: string;
}

export const SchedulingWidget: React.FC<SchedulingWidgetProps> = ({
  url,
  buttonText = "Schedule a meeting",
  provider = 'calendly'
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { agent, organization, agentChatUser } = useChatContext();
  
  // Get the scheduling link from the agent if not provided directly
  // First check if the skills_scheduling object exists and has scheduling_link
  const agentSchedulingLink = agent?.skills_scheduling as SkillsScheduling | undefined;
  const schedulingLink = url || agentSchedulingLink?.scheduling_link;
  
  // Use organization primary color for button styling
  const primaryColor = organization?.brand_color || "#4F46E5";
  const darkerColor = adjustColor(primaryColor, -20);
  
  useEffect(() => {
    // Load the Calendly script for popup widget
    const scriptId = 'calendly-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement;

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://assets.calendly.com/assets/external/widget.js';
      script.async = true;
      script.onload = () => {
        setIsLoaded(true);
      };
      document.body.appendChild(script);
    } else {
      // Script already exists
      setIsLoaded(true);
    }
  }, []);

  const handleButtonClick = () => {
    // Ensure Calendly is loaded
    if (!isLoaded) {
      setError('Scheduling service is still loading. Please try again in a moment.');
      return;
    }
    
    if (!schedulingLink) {
      setError('No scheduling link available');
      return;
    }
    
    // Get user info for prefilling
    const prefillParams: Record<string, string> = {};
    
    if (agentChatUser?.name) {
      prefillParams.name = agentChatUser.name;
    }
    
    if (agentChatUser?.email) {
      prefillParams.email = agentChatUser.email;
    }
    
    // Check if phone exists before using it (not in the type definition)
    const phone = (agentChatUser as any)?.phone;
    if (phone) {
      prefillParams.phone = phone;
    }
    
    // Build the URL with prefill parameters
    let fullUrl = schedulingLink;
    if (Object.keys(prefillParams).length > 0) {
      const separator = schedulingLink.includes('?') ? '&' : '?';
      const params = new URLSearchParams(prefillParams);
      fullUrl = `${schedulingLink}${separator}${params.toString()}`;
    }
    
    // Open Calendly popup
    if ((window as any).Calendly) {
      (window as any).Calendly.initPopupWidget({
        url: fullUrl
      });
    } else {
      // Fallback - open in new window
      window.open(fullUrl, '_blank');
    }
  };

  if (error) {
    return (
      <div className="w-full p-3 bg-red-50 text-red-600 border border-red-200 rounded-md my-2 text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="w-full my-4 flex justify-center">
      <button 
        className="scheduling-button"
        onClick={handleButtonClick}
        style={{
          backgroundColor: primaryColor,
          color: 'white',
          padding: '12px 24px',
          border: 'none',
          borderRadius: '4px',
          fontSize: '16px',
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'background-color 0.3s ease',
          display: 'inline-block',
          textDecoration: 'none',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif'
        }}
        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = darkerColor)}
        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = primaryColor)}
      >
        {buttonText}
      </button>
    </div>
  );
};

// Helper function to adjust color brightness
function adjustColor(color: string, amount: number): string {
  // Remove # if present
  color = color.replace(/^#/, '');
  
  // Parse the color
  let r = parseInt(color.substring(0, 2), 16);
  let g = parseInt(color.substring(2, 4), 16);
  let b = parseInt(color.substring(4, 6), 16);
  
  // Adjust each channel
  r = Math.max(0, Math.min(255, r + amount));
  g = Math.max(0, Math.min(255, g + amount));
  b = Math.max(0, Math.min(255, b + amount));
  
  // Convert back to hex
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
} 