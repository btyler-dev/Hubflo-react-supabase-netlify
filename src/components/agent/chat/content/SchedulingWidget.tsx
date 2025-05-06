import React, { useEffect, useState } from 'react';

interface SchedulingWidgetProps {
  url: string;
  height?: number;
  provider?: 'calendly' | 'google' | 'other';
}

export const SchedulingWidget: React.FC<SchedulingWidgetProps> = ({
  url,
  height = 700, // Default to 700px (common for Calendly)
  provider = 'calendly'
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setError('No URL provided for scheduling widget');
      return;
    }

    try {
      // For Calendly
      if (provider === 'calendly') {
        if (!url.includes('calendly.com')) {
          setError('Invalid Calendly URL');
          return;
        }

        // Load Calendly script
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
      } else {
        // Other providers just mark as loaded
        setIsLoaded(true);
      }
    } catch (err) {
      console.error('Error loading scheduling widget:', err);
      setError('Failed to load scheduling widget');
    }
  }, [url, provider]);

  if (error) {
    return (
      <div className="w-full p-4 bg-red-50 text-red-600 border border-red-200 rounded-md my-2">
        Error: {error}
      </div>
    );
  }

  return (
    <div className="w-full max-w-[80%] mx-auto my-4 border rounded-md overflow-hidden bg-white">
      {!isLoaded && (
        <div className="flex items-center justify-center h-24">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      )}
      
      <div 
        className="calendly-inline-widget" 
        data-url={url}
        style={{ 
          minWidth: '320px', 
          height: `${height}px`,
          display: isLoaded ? 'block' : 'none'
        }}
      ></div>
    </div>
  );
}; 