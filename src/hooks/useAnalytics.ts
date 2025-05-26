import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

declare global {
  interface Window {
    analytics: {
      page: (properties?: Record<string, any>) => void;
      track: (event: string, properties?: Record<string, any>) => void;
      identify: (userId: string, traits?: Record<string, any>) => void;
      group: (groupId: string, traits?: Record<string, any>) => void;
      reset: () => void;
    };
  }
}

export function usePageTracking() {
  const location = useLocation();
  const prevPathname = useRef<string>(location.pathname);

  useEffect(() => {
    // Only track if the path has changed
    if (location.pathname !== prevPathname.current) {
      const pageProperties = {
        path: location.pathname,
        url: window.location.href,
        title: document.title,
        search: location.search,
        hash: location.hash,
      };

      // Track page view in Segment
      if (window.analytics) {
        window.analytics.page(pageProperties);
      }

      // Update the previous pathname
      prevPathname.current = location.pathname;
    }
  }, [location]);
}

export const analytics = {
  /**
   * Track a user sign in
   */
  trackSignIn: (userId: string, properties?: Record<string, any>) => {
    if (window.analytics) {
      window.analytics.identify(userId, properties);
      window.analytics.track('User Signed In', properties);
    }
  },

  /**
   * Track a user sign up (from frontend)
   */
  trackSignUp: (userId: string, properties?: Record<string, any>) => {
    if (window.analytics) {
      window.analytics.identify(userId, properties);
      window.analytics.track('User Signed Up', properties);
    }
  },

  /**
   * Track agent creation
   */
  trackAgentCreated: (properties: { 
    agentId: string;
    agentName: string;
    [key: string]: any;
  }) => {
    if (window.analytics) {
      window.analytics.track('Agent Created', properties);
    }
  },

  /**
   * Reset analytics (usually on logout)
   */
  reset: () => {
    if (window.analytics) {
      window.analytics.reset();
    }
  }
};

export default analytics; 