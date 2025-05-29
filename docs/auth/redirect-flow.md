# Authentication Redirect Flow Implementation

**Created:** 2025-01-27
**Last Updated:** 2025-01-27

## Overview

Implemented a centralized authentication redirect system that handles all post-authentication redirects based on user state, organization subscription status, and onboarding completion. This fixes issues with redirect loops, 404 flashes, and provides a maintainable solution for authentication flows.

## Problem Description

The application had several authentication redirect issues:
1. Users would see a 404 error flash during signup due to auth state transitions
2. Hardcoded redirects in various places made the flow unpredictable
3. Aggressive subscription checks in App.tsx would redirect users during onboarding
4. Multiple redirect logic scattered across components
5. Race conditions between auth state updates and redirects

## Implementation Details

### 1. Centralized Redirect Service (`src/services/redirectService.ts`)

Created a dedicated service that handles all redirect decisions based on business logic:

```typescript
export const redirectService = {
  async getPostAuthRedirect(
    user: User,
    organization: Tables<"organizations"> | null,
    isNewUser: boolean = false
  ): Promise<RedirectDecision> {
    // Business logic for redirects:
    // 1. New users → /user-onboarding
    if (isNewUser) {
      return { path: "/user-onboarding", reason: "New user signup" };
    }
    
    // 2. No organization → /user-onboarding  
    if (!organization) {
      return { path: "/user-onboarding", reason: "No organization found" };
    }
    
    // 3. Active/trialing subscription → /
    if (organization.subscription_status === "active" || 
        organization.subscription_status === "trialing") {
      return { path: "/", reason: "Active subscription" };
    }
    
    // 4. Inactive subscription → /pricing
    if (organization.subscription_status && 
        !["active", "trialing"].includes(organization.subscription_status)) {
      return { path: "/pricing", reason: "Inactive subscription" };
    }
    
    // 5. No subscription + incomplete onboarding → /user-onboarding
    const onboardingMeta = organization.onboarding_meta as { completed?: boolean } | null;
    if (!onboardingMeta?.completed) {
      return { path: "/user-onboarding", reason: "Incomplete onboarding" };
    }
    
    // 6. No subscription + complete onboarding → /payment
    return { path: "/payment", reason: "Onboarding complete, no subscription" };
  },
  
  setIntendedDestination(path: string): void {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("redirectAfterAuth", path);
    }
  },
  
  getAndClearIntendedDestination(): string | null {
    if (typeof window === "undefined") return null;
    
    const path = sessionStorage.getItem("redirectAfterAuth");
    if (path) {
      sessionStorage.removeItem("redirectAfterAuth");
    }
    return path;
  }
}
```

### 2. Enhanced Auth State Tracking

Updated `useAuthState` hook to track authentication events:
- Added `lastAuthEvent` to track auth state changes
- Improved logging for debugging auth flows
- Properly handle SIGNED_IN, SIGNED_OUT events

### 3. Centralized Redirect Handling in AuthContext

AuthContext now orchestrates all post-auth redirects:
- Waits for all data (user, organization, profile) to load
- Checks for intended destinations (protected routes)
- Applies business logic for redirect decisions
- Only redirects when coming from auth pages or marked with `fromAuth` or `isNewUser` state

### 4. Cleaned Up Components

- **Login**: Simplified to mark navigation state as `fromAuth`
- **Register**: Uses `isNewUser` flag for new registrations
- **AuthCallback**: Marks OAuth callbacks as `fromAuth`
- **ProtectedRoute**: Stores intended destination before redirecting to login
- **App.tsx**: Removed aggressive subscription check

## Key Decision Points

- **Decision 1: Centralized Logic**
  All redirect decisions are made in one place (redirectService), making it easy to update business rules without touching multiple components.

- **Decision 2: Wait for Complete Data**
  The system waits for user, organization, and profile data before making redirect decisions, preventing race conditions.

- **Decision 3: Respect User Intent**
  The system stores and respects intended destinations when users try to access protected routes.

- **Decision 4: Clear State Marking**
  Components mark navigation state (fromAuth, isNewUser) to help the central system make appropriate decisions.

## Code Patterns

### Marking Auth Navigation
```typescript
// In Login component after successful auth
navigate(from, { replace: true, state: { fromAuth: true } });

// In Register component for new users
navigate("/user-onboarding", {
  state: { isNewUser: true },
  replace: true
});
```

### Storing Intended Destinations
```typescript
// In ProtectedRoute before redirecting to login
redirectService.setIntendedDestination(location.pathname);
```

### Central Redirect Logic
```typescript
// In AuthContext useEffect
if (isOnPublicPath || location.state?.fromAuth || location.state?.isNewUser) {
  const decision = await redirectService.getPostAuthRedirect(
    user,
    organization,
    location.state?.isNewUser
  );
  
  if (location.pathname !== decision.path) {
    navigate(decision.path, { replace: true });
  }
}
```

## Benefits

1. **Predictable Flow**: All redirects follow consistent business logic
2. **No Race Conditions**: Waits for complete data before redirecting
3. **Maintainable**: Business logic centralized in one service
4. **User-Friendly**: Respects intended destinations and prevents redirect loops
5. **Public Routes Unaffected**: Public agent pages continue to work without authentication

## Considerations for Future Development

1. Consider adding analytics tracking for redirect decisions
2. May want to add role-based redirects (admin vs regular user)
3. Could add a redirect history for debugging
4. Consider handling edge cases like email verification required
5. May need to handle subscription trial expiration redirects

## Testing Checklist

- [x] New user signup redirects to onboarding
- [x] Existing user with active subscription redirects to home
- [x] User with cancelled subscription redirects to pricing
- [x] User with incomplete onboarding redirects to onboarding
- [x] User with complete onboarding but no subscription redirects to payment
- [x] Protected route access stores intended destination
- [x] Public agent pages remain accessible without auth 