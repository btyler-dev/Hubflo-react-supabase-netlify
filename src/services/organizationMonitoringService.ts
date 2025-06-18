import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

export interface OrganizationMonitoringData {
  id: string;
  name: string;
  logo_url: string | null;
  created_at: string | null;
  website: string | null;
  subscription_status: string | null;
  active_agents_count: number | null;
  onboarding_meta: any | null;
  // Profile data (user associated with organization)
  profile_full_name: string | null;
  profile_email: string | null;
  profile_first_name: string | null;
  profile_last_name: string | null;
  // Industry data
  industry_name: string | null;
  industry_emoji: string | null;
  // Plan data
  plan_name: string | null;
  plan_monthly_price: number | null;
}

export const organizationMonitoringService = {
  async getRecentOrganizations(): Promise<{
    data: OrganizationMonitoringData[] | null;
    error: Error | null;
  }> {
    try {
      // First, let's get all organizations to debug the issue
      // TODO: Add back date filter after confirming data exists
      const { data: organizations, error } = await supabase
        .from("organizations")
        .select(`
          id,
          name,
          logo_url,
          created_at,
          website,
          subscription_status,
          active_agents_count,
          onboarding_meta,
          industry_id,
          plan_id,
          profiles!inner(
            id,
            email,
            first_name,
            last_name,
            full_name
          ),
          industries(
            name,
            emoji
          ),
          plans(
            name,
            monthly_price
          )
        `)
        // Temporarily removed date filter: .gte("created_at", "2025-06-16")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) {
        console.error("Database error:", error);
        return { data: null, error: new Error(`Database error: ${error.message}`) };
      }

      if (!organizations || organizations.length === 0) {
        console.log("No organizations found in database");
        return { data: [], error: null };
      }

      console.log(`Found ${organizations.length} organizations`);
      console.log("Sample organization:", organizations[0]);

      // Transform the data to match our interface
      const transformedData: OrganizationMonitoringData[] = organizations.map((org: any) => ({
        id: org.id,
        name: org.name,
        logo_url: org.logo_url,
        created_at: org.created_at,
        website: org.website,
        subscription_status: org.subscription_status,
        active_agents_count: org.active_agents_count,
        onboarding_meta: org.onboarding_meta,
        // Handle profiles data (should be array but we want first profile)
        profile_full_name: Array.isArray(org.profiles) && org.profiles.length > 0 
          ? org.profiles[0].full_name || `${org.profiles[0].first_name || ''} ${org.profiles[0].last_name || ''}`.trim() || null
          : null,
        profile_email: Array.isArray(org.profiles) && org.profiles.length > 0 
          ? org.profiles[0].email 
          : null,
        profile_first_name: Array.isArray(org.profiles) && org.profiles.length > 0 
          ? org.profiles[0].first_name 
          : null,
        profile_last_name: Array.isArray(org.profiles) && org.profiles.length > 0 
          ? org.profiles[0].last_name 
          : null,
        // Handle industry data
        industry_name: org.industries?.name || null,
        industry_emoji: org.industries?.emoji || null,
        // Handle plan data
        plan_name: org.plans?.name || null,
        plan_monthly_price: org.plans?.monthly_price || null,
      }));

      return { data: transformedData, error: null };
    } catch (error) {
      console.error("Service error:", error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error("Unknown error occurred")
      };
    }
  },

  // Helper function to get display name from profile data
  getDisplayName(org: OrganizationMonitoringData): string {
    if (org.profile_full_name) {
      return org.profile_full_name;
    }
    
    const firstName = org.profile_first_name || '';
    const lastName = org.profile_last_name || '';
    const fullName = `${firstName} ${lastName}`.trim();
    
    return fullName || 'Unknown User';
  },

  // Helper function to get onboarding stage
  getOnboardingStage(onboardingMeta: any): string {
    if (!onboardingMeta) return "Not Started";
    
    if (onboardingMeta.completed === true) {
      return "Completed";
    }
    
    const currentStep = onboardingMeta.current_step || 1;
    const completedSteps = onboardingMeta.completed_steps || [];
    
    if (completedSteps.length > 0) {
      return "In Progress";
    }
    
    return "Not Started";
  },

  // Helper function to get subscription status display
  getSubscriptionStatusDisplay(status: string | null): {
    text: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    className: string;
  } {
    const statusLower = (status || 'free').toLowerCase();
    
    switch (statusLower) {
      case 'active':
        return {
          text: 'Active',
          variant: 'default',
          className: 'bg-green-100 text-green-800 border-green-200'
        };
      case 'trialing':
        return {
          text: 'Trial',
          variant: 'secondary',
          className: 'bg-blue-100 text-blue-800 border-blue-200'
        };
      case 'past_due':
        return {
          text: 'Past Due',
          variant: 'destructive',
          className: 'bg-red-100 text-red-800 border-red-200'
        };
      case 'canceled':
        return {
          text: 'Canceled',
          variant: 'secondary',
          className: 'bg-gray-100 text-gray-800 border-gray-200'
        };
      case 'free':
      default:
        return {
          text: 'Free',
          variant: 'outline',
          className: 'bg-gray-50 text-gray-700 border-gray-200'
        };
    }
  }
}; 