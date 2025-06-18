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
  async getRecentOrganizations(sinceDate?: string): Promise<{
    data: OrganizationMonitoringData[] | null;
    error: Error | null;
    count: number;
  }> {
    try {
      let query = supabase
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
          profiles!inner(
            full_name,
            email,
            first_name,
            last_name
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
        .eq("is_super_admin", false) // Exclude super admin organizations
        .order("created_at", { ascending: false });

      // Filter by date if provided (default to June 16, 2025 if not specified)
      const filterDate = sinceDate || "2025-06-16";
      query = query.gte("created_at", filterDate);

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching organizations:", error);
        return { data: null, error: new Error(error.message), count: 0 };
      }

      // Transform the data to flatten the nested structure
      const transformedData: OrganizationMonitoringData[] = (data || []).map((org: any) => ({
        id: org.id,
        name: org.name,
        logo_url: org.logo_url,
        created_at: org.created_at,
        website: org.website,
        subscription_status: org.subscription_status,
        active_agents_count: org.active_agents_count,
        onboarding_meta: org.onboarding_meta,
        // Get the first profile (there should only be one primary user per org)
        profile_full_name: org.profiles?.[0]?.full_name || null,
        profile_email: org.profiles?.[0]?.email || null,
        profile_first_name: org.profiles?.[0]?.first_name || null,
        profile_last_name: org.profiles?.[0]?.last_name || null,
        // Industry data
        industry_name: org.industries?.name || null,
        industry_emoji: org.industries?.emoji || null,
        // Plan data
        plan_name: org.plans?.name || null,
        plan_monthly_price: org.plans?.monthly_price || null,
      }));

      return { 
        data: transformedData, 
        error: null, 
        count: transformedData.length 
      };
    } catch (error) {
      console.error("Failed to fetch organizations:", error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error("Unknown error"),
        count: 0
      };
    }
  },

  // Helper function to determine onboarding stage
  getOnboardingStage(onboarding_meta: any): string {
    if (!onboarding_meta) return "Not Started";
    
    const { completed, current_step, completed_steps } = onboarding_meta;
    
    if (completed === true) return "Completed";
    
    const currentStep = current_step || 1;
    const completedStepsCount = Array.isArray(completed_steps) ? completed_steps.length : 0;
    
    // Define stage names based on onboarding flow
    const stages = [
      "Welcome",
      "Business Info", 
      "Industry Selection",
      "Agent Setup",
      "Final Setup"
    ];
    
    if (currentStep <= stages.length) {
      return `Step ${currentStep}: ${stages[currentStep - 1]}`;
    }
    
    return `Step ${currentStep}`;
  },

  // Helper function to get subscription status display
  getSubscriptionStatusDisplay(status: string | null): {
    text: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    className?: string;
  } {
    switch (status?.toLowerCase()) {
      case "active":
        return { text: "Active", variant: "default", className: "bg-green-100 text-green-800 border-green-200" };
      case "trialing":
        return { text: "Trial", variant: "secondary", className: "bg-blue-100 text-blue-800 border-blue-200" };
      case "past_due":
        return { text: "Past Due", variant: "destructive", className: "bg-orange-100 text-orange-800 border-orange-200" };
      case "canceled":
      case "cancelled":
        return { text: "Canceled", variant: "outline", className: "bg-gray-100 text-gray-800 border-gray-200" };
      case "incomplete":
        return { text: "Incomplete", variant: "outline", className: "bg-yellow-100 text-yellow-800 border-yellow-200" };
      default:
        return { text: "Free", variant: "secondary", className: "bg-gray-100 text-gray-600 border-gray-200" };
    }
  },

  // Helper function to format display name
  getDisplayName(orgData: OrganizationMonitoringData): string {
    if (orgData.profile_full_name) {
      return orgData.profile_full_name;
    }
    
    if (orgData.profile_first_name || orgData.profile_last_name) {
      return `${orgData.profile_first_name || ""} ${orgData.profile_last_name || ""}`.trim();
    }
    
    return "Unknown User";
  }
}; 