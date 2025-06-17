import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// Subscription data configuration (removed 'subscription' content_category)
const SUBSCRIPTION_DATA = {
  value: 90,
  currency: 'USD',
  content_ids: ['hubflo-subscription'],
  contents: [{ id: 'hubflo-subscription', quantity: 1 }],
  content_type: 'product',
  content_name: 'Hubflo AI Subscription',
  num_items: 1,
} as const;

declare global {
  interface Window {
    analytics: {
      page: (properties?: Record<string, any>) => void;
      track: (event: string, properties?: Record<string, any>) => void;
      identify: (userId: string, traits?: Record<string, any>) => void;
      group: (groupId: string, traits?: Record<string, any>) => void;
      reset: () => void;
    };
    dataLayer?: any[]; // Made optional
  }
}

// Defensive dataLayer initialization
const ensureDataLayer = () => {
  if (typeof window !== 'undefined') {
    window.dataLayer = window.dataLayer || [];
  }
};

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
      ensureDataLayer();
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
    
    // Send to GTM for Meta Pixel - properties first, then fixed values
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...properties,
        event: 'user_signed_in',
        user_id: userId,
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
    
    // Send Lead event to GTM for Meta Pixel - properties first, then fixed values
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...properties,
        event: 'Lead',
        user_id: userId,
        content_name: 'User Registration',
        content_category: 'signup',
        status: true,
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
    
    // Send to GTM for Meta Pixel - properties first, then fixed values
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...properties,
        event: 'agent_created',
        agent_id: properties.agentId,
        agent_name: properties.agentName,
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
      ...SUBSCRIPTION_DATA,
      ...properties
    };

    if (window.analytics) {
      window.analytics.track('Initiate Checkout', eventData);
    }
    
    // Send InitiateCheckout event to GTM for Meta Pixel
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...eventData,
        event: 'InitiateCheckout',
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
      ...SUBSCRIPTION_DATA,
      ...properties
    };

    if (window.analytics) {
      window.analytics.track('Purchase', eventData);
    }
    
    // Send Purchase event to GTM for Meta Pixel
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...eventData,
        event: 'Purchase',
      });
    }
  },

  /**
   * Track general lead generation events (different from signup Lead event)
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
      content_category: 'general_lead',
      ...properties
    };

    if (window.analytics) {
      window.analytics.track('Lead', eventData);
    }
    
    // Send GeneralLead event to GTM for Meta Pixel (renamed to avoid confusion with signup Lead)
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...eventData,
        event: 'GeneralLead',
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