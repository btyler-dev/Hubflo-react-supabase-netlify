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
    dataLayer: any[];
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

      // Send virtual pageview to GTM for Meta Pixel
      if (window.dataLayer) {
        window.dataLayer.push({
          event: 'spa_page_view',
          page_title: document.title,
          page_location: window.location.href,
          page_path: location.pathname,
        });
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
    
    // Send to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'user_signed_in',
        user_id: userId,
        ...properties
      });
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
    
    // Send to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'user_signed_up',
        user_id: userId,
        ...properties
      });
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
    
    // Send to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'agent_created',
        agent_id: properties.agentId,
        agent_name: properties.agentName,
        ...properties
      });
    }
  },

  /**
   * Track purchase events
   */
  trackPurchase: (value: number, currency: string = 'USD', properties?: Record<string, any>) => {
    if (window.analytics) {
      window.analytics.track('Purchase', { value, currency, ...properties });
    }
    
    // Send to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'purchase',
        value: value,
        currency: currency,
        ...properties
      });
    }
  },

  /**
   * Track lead generation events
   */
  trackLead: (email?: string, properties?: Record<string, any>) => {
    if (window.analytics) {
      window.analytics.track('Lead', { email, ...properties });
    }
    
    // Send to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'lead',
        email: email,
        ...properties
      });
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