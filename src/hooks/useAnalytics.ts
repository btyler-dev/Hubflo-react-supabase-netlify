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
   * Identify a user in Segment with comprehensive profile data
   */
  identify: (userId: string, traits?: {
    email?: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    organizationId?: string;
    organizationName?: string;
    plan?: string;
    industry?: string;
    [key: string]: any;
  }) => {
    if (window.analytics) {
      window.analytics.identify(userId, traits);
    }
  },

  /**
   * Group user with their organization in Segment
   */
  group: (organizationId: string, traits?: {
    name?: string;
    plan?: string;
    industry?: string;
    website?: string;
    employeeCount?: number;
    subscriptionStatus?: string;
    [key: string]: any;
  }) => {
    if (window.analytics) {
      window.analytics.group(organizationId, traits);
    }
  },

  /**
   * Comprehensive user identification with organization data
   * Call this whenever user logs in or user/organization data changes
   */
  identifyUser: (user: {
    id: string;
    email?: string;
    user_metadata?: any;
  }, organization?: {
    id: string;
    name: string;
    plan_id?: string;
    industry_id?: string;
    website?: string;
    subscription_status?: string;
    active_agents_count?: number;
    created_at?: string;
    [key: string]: any;
  }, userProfile?: {
    firstName?: string;
    lastName?: string;
    [key: string]: any;
  }) => {
    if (!window.analytics) return;

    // Prepare user traits
    const userTraits: Record<string, any> = {
      email: user.email,
      userId: user.id,
    };

    // Add name information if available
    if (userProfile?.firstName) {
      userTraits.firstName = userProfile.firstName;
    }
    if (userProfile?.lastName) {
      userTraits.lastName = userProfile.lastName;
    }
    if (userProfile?.firstName || userProfile?.lastName) {
      userTraits.name = `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim();
    }

    // Add organization information to user traits
    if (organization) {
      userTraits.organizationId = organization.id;
      userTraits.organizationName = organization.name;
      userTraits.plan = organization.plan_id;
      userTraits.industry = organization.industry_id;
      userTraits.website = organization.website;
      userTraits.subscriptionStatus = organization.subscription_status;
    }

    // Add any additional metadata
    if (user.user_metadata) {
      Object.assign(userTraits, user.user_metadata);
    }

    // Identify user in Segment
    analytics.identify(user.id, userTraits);

    // Group user with organization if available
    if (organization) {
      const organizationTraits: Record<string, any> = {
        name: organization.name,
        plan: organization.plan_id,
        industry: organization.industry_id,
        website: organization.website,
        subscriptionStatus: organization.subscription_status,
        activeAgentsCount: organization.active_agents_count,
        createdAt: organization.created_at,
      };

      analytics.group(organization.id, organizationTraits);
    }
  },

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
   * Track a user sign up - Meta Pixel CompleteRegistration event
   */
  trackSignUp: (userId: string, properties?: Record<string, any>) => {
    if (window.analytics) {
      window.analytics.identify(userId, properties);
      window.analytics.track('User Signed Up', properties);
    }
    
    // Send CompleteRegistration event to GTM for Meta Pixel - properties first, then fixed values
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...properties,
        event: 'CompleteRegistration',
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
   * Track general lead generation events (different from signup CompleteRegistration event)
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
  },

  /**
   * Track conversation started event
   */
  trackConversationStarted: (properties: {
    agentId: string;
    agentName: string;
    conversationId: string;
    userType?: 'lead' | 'customer' | 'anonymous';
    [key: string]: any;
  }) => {
    if (window.analytics) {
      window.analytics.track('Conversation Started', properties);
    }
    
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...properties,
        event: 'conversation_started',
        agent_id: properties.agentId,
        conversation_id: properties.conversationId,
      });
    }
  },

  /**
   * Track knowledge base item added
   */
  trackKnowledgeAdded: (properties: {
    type: 'file' | 'link' | 'text';
    agentId?: string;
    organizationId: string;
    [key: string]: any;
  }) => {
    if (window.analytics) {
      window.analytics.track('Knowledge Added', properties);
    }
    
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...properties,
        event: 'knowledge_added',
      });
    }
  },

  /**
   * Track subscription events
   */
  trackSubscriptionEvent: (eventType: 'trial_started' | 'upgraded' | 'downgraded' | 'cancelled', properties?: {
    planId?: string;
    planName?: string;
    value?: number;
    currency?: string;
    [key: string]: any;
  }) => {
    const eventData = {
      subscription_event: eventType,
      ...properties
    };

    if (window.analytics) {
      window.analytics.track('Subscription Event', eventData);
    }
    
    ensureDataLayer();
    if (window.dataLayer) {
      window.dataLayer.push({
        ...eventData,
        event: 'subscription_event',
      });
    }
  },

  /**
   * Track page visits for key business pages
   */
  trackPageVisit: (pageName: string, properties?: {
    [key: string]: any;
  }) => {
    const eventData = {
      page_name: pageName,
      ...properties
    };

    if (window.analytics) {
      window.analytics.track('Page Visited', eventData);
    }
  }
};

export default analytics; 