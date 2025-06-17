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
   * Track a user sign up - Meta Pixel Lead event
   */
  trackSignUp: (userId: string, properties?: Record<string, any>) => {
    if (window.analytics) {
      window.analytics.identify(userId, properties);
      window.analytics.track('User Signed Up', properties);
    }
    
    // Send Lead event to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'Lead',
        user_id: userId,
        content_name: 'User Registration',
        content_category: 'signup',
        status: true,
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
   * Track InitiateCheckout - when user reaches payment page
   */
  trackInitiateCheckout: (properties?: {
    value?: number;
    currency?: string;
    content_ids?: string[];
    contents?: Array<{id: string, quantity: number}>;
    num_items?: number;
    content_category?: string;
    content_name?: string;
    [key: string]: any;
  }) => {
    const eventData = {
      value: 90, // Default subscription value
      currency: 'USD',
      content_ids: ['hubflo-subscription'],
      contents: [{ id: 'hubflo-subscription', quantity: 1 }],
      content_type: 'product',
      content_name: 'Hubflo AI Subscription',
      content_category: 'subscription',
      num_items: 1,
      ...properties
    };

    if (window.analytics) {
      window.analytics.track('Initiate Checkout', eventData);
    }
    
    // Send InitiateCheckout event to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'InitiateCheckout',
        ...eventData
      });
    }
  },

  /**
   * Track Purchase - when user completes payment
   */
  trackPurchase: (properties?: {
    value?: number;
    currency?: string;
    content_ids?: string[];
    contents?: Array<{id: string, quantity: number}>;
    content_type?: string;
    content_name?: string;
    content_category?: string;
    num_items?: number;
    [key: string]: any;
  }) => {
    const eventData = {
      value: 90, // Required for Meta Pixel
      currency: 'USD', // Required for Meta Pixel
      content_ids: ['hubflo-subscription'],
      contents: [{ id: 'hubflo-subscription', quantity: 1 }],
      content_type: 'product',
      content_name: 'Hubflo AI Subscription',
      content_category: 'subscription',
      num_items: 1,
      ...properties
    };

    if (window.analytics) {
      window.analytics.track('Purchase', eventData);
    }
    
    // Send Purchase event to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'Purchase',
        ...eventData
      });
    }
  },

  /**
   * Track lead generation events (general leads, not signup)
   */
  trackLead: (properties?: {
    email?: string;
    content_name?: string;
    content_category?: string;
    value?: number;
    currency?: string;
    [key: string]: any;
  }) => {
    const eventData = {
      content_name: 'Lead Generation',
      content_category: 'lead',
      ...properties
    };

    if (window.analytics) {
      window.analytics.track('Lead', eventData);
    }
    
    // Send Lead event to GTM for Meta Pixel
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'Lead',
        ...eventData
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