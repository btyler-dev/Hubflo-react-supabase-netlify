import { Tables } from "@/types/database.types";
import { User } from "@supabase/supabase-js";

/**
 * Represents the possible redirect paths in the application
 */
export type RedirectPath =
  | "/"
  | "/pricing"
  | "/user-onboarding"
  | "/payment"
  | "/thank-you";

/**
 * Contains the redirect decision and reasoning for post-authentication flows
 */
export interface RedirectDecision {
  path: RedirectPath;
  reason: string;
}

/**
 * Union type for different user object shapes that can be passed to redirect service
 */
export type AuthUser =
  | Tables<"profiles">
  | User
  | {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    };

export const redirectService = {
  /**
   * Determines where to redirect after authentication based on user state
   */
  async getPostAuthRedirect(
    user: AuthUser,
    organization: Tables<"organizations"> | null,
    isNewUser: boolean = false,
  ): Promise<RedirectDecision> {
    console.log("[RedirectService] Determining post-auth redirect:", {
      userId: user?.id,
      organizationId: organization?.id,
      subscriptionStatus: organization?.subscription_status,
      onboardingMeta: organization?.onboarding_meta,
      isNewUser,
      hasOrganization: !!organization,
    });

    // 1. New users always go to onboarding
    if (isNewUser) {
      console.log(
        "[RedirectService] New user detected, redirecting to onboarding",
      );
      return {
        path: "/user-onboarding",
        reason: "New user signup",
      };
    }

    // 2. No organization - for new users, this might be a timing issue
    if (!organization) {
      console.log("[RedirectService] No organization found");

      // Check if this might be a new user with delayed organization creation
      const pendingNewUserRedirect =
        typeof window !== "undefined" &&
        sessionStorage.getItem("pendingNewUserRedirect") === "true";

      if (pendingNewUserRedirect) {
        console.log(
          "[RedirectService] Pending new user with missing organization, redirecting to onboarding anyway",
        );
        return {
          path: "/user-onboarding",
          reason: "New user with delayed organization creation",
        };
      }

      console.log(
        "[RedirectService] No organization found, redirecting to onboarding",
      );
      return {
        path: "/user-onboarding",
        reason: "No organization found",
      };
    }

    // 3. Active or trialing subscription - go to home
    if (
      organization.subscription_status === "active" ||
      organization.subscription_status === "trialing"
    ) {
      console.log(
        "[RedirectService] Active/trialing subscription, redirecting to home",
      );
      return {
        path: "/",
        reason: "Active subscription",
      };
    }

    // 4. Cancelled/inactive subscription - go to pricing
    if (
      organization.subscription_status &&
      !["active", "trialing"].includes(organization.subscription_status)
    ) {
      console.log(
        "[RedirectService] Inactive subscription, redirecting to pricing",
      );
      return {
        path: "/pricing",
        reason: "Inactive subscription",
      };
    }

    // 5. No subscription - check onboarding status
    // First check the onboarding_meta JSON field
    interface OnboardingMeta {
      completed?: boolean;
      current_step?: number;
      completed_steps?: number[];
    }

    const onboardingMeta =
      organization.onboarding_meta as OnboardingMeta | null;
    const isOnboardingCompleted = onboardingMeta?.completed === true;

    console.log("[RedirectService] Checking onboarding status:", {
      onboardingMeta,
      isCompleted: isOnboardingCompleted,
    });

    if (!isOnboardingCompleted) {
      console.log(
        "[RedirectService] Incomplete onboarding, redirecting to onboarding",
      );
      return {
        path: "/user-onboarding",
        reason: "Incomplete onboarding",
      };
    }

    // 6. Completed onboarding but no subscription - go to payment
    console.log(
      "[RedirectService] Onboarding complete but no subscription, redirecting to payment",
    );
    return {
      path: "/payment",
      reason: "Onboarding complete, no subscription",
    };
  },

  /**
   * Store intended destination before redirecting to auth
   */
  setIntendedDestination(path: string) {
    console.log("[RedirectService] Storing intended destination:", path);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("redirectAfterAuth", path);
    }
  },

  /**
   * Get and clear intended destination
   */
  getAndClearIntendedDestination(): string | null {
    if (typeof window === "undefined") {
      return null;
    }

    const path = sessionStorage.getItem("redirectAfterAuth");
    if (path) {
      console.log(
        "[RedirectService] Retrieved and clearing intended destination:",
        path,
      );
      sessionStorage.removeItem("redirectAfterAuth");
    }
    return path;
  },
};
