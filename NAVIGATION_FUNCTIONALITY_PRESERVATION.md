# 🔒 CRITICAL: Navigation Functionality Preservation Guide

## Overview

When resolving merge conflicts with main, we **MUST PRESERVE** all the patient navigation functionality we just implemented. This document outlines exactly what needs to be maintained.

## 🚨 CONFLICTS IDENTIFIED

Based on the merge attempt, there are conflicts in:

1. **src/App.tsx** - Minor import conflict (StyleGuide)
2. **src/pages/Home.tsx** - Navigation logic conflicts
3. **supabase/data/remote_data.sql** - Data conflicts

## 🔐 CRITICAL FUNCTIONALITY TO PRESERVE

### 1. Patient Registration Flow (useRegisterForm.ts)

**MUST PRESERVE THESE CHANGES:**

#### Enhanced Registration Steps

```typescript
enum RegistrationStep {
  INITIAL = "initial",
  CREATING_ACCOUNT = "creating_account",
  WAITING_FOR_SESSION = "waiting_for_session",
  CREATING_ORGANIZATION = "creating_organization",
  FINALIZING = "finalizing",
  WAITING_FOR_PROFILE_REFRESH = "waiting_for_profile_refresh",
  WAITING_FOR_AUTH_CONTEXT = "waiting_for_auth_context",
  PREPARING_ONBOARDING = "preparing_onboarding",
  TAKING_A_BREATH = "taking_a_breath", // ⭐ CRITICAL: 2-second patient wait
  COMPLETE = "complete",
  ERROR = "error",
}
```

#### SessionStorage Registration Flag

```typescript
// At start of registration
sessionStorage.setItem("registrationInProgress", "true");

// At end of registration (success or error)
sessionStorage.removeItem("registrationInProgress");
```

#### Patient Loading Messages

```typescript
// More descriptive, calmer loading messages for each step
case RegistrationStep.CREATING_ACCOUNT:
  return ["Creating your account..."];
case RegistrationStep.WAITING_FOR_SESSION:
  return ["Setting up authentication..."];
// ... etc
case RegistrationStep.TAKING_A_BREATH:
  return ["Getting ready..."]; // ⭐ CRITICAL: Calm message during 2-second wait
```

#### Direct Navigation to Onboarding

```typescript
// ⭐ CRITICAL: Direct navigation, no intermediate `/` page
navigate("/user-onboarding", {
  replace: true,
  state: {
    isNewUser: true,
    fromAuth: true,
    registrationCompleted: true,
  },
});
```

#### Wait for AuthContext Function

```typescript
// ⭐ CRITICAL: Complete waitForAuthContextData function
const waitForAuthContextData = async (
  expectedUserId: string,
): Promise<void> => {
  // ... full implementation that waits for user, organization, and auth to load
};
```

### 2. Non-Interfering Register Component (Register.tsx)

**MUST PRESERVE THESE CHANGES:**

#### Conditional Redirect Prevention

```typescript
// ⭐ CRITICAL: Only redirect if NOT in loading state
useEffect(() => {
  if (user && !showLoadingScreen) {
    navigate("/", { replace: true });
  }
}, [user, navigate, showLoadingScreen]);

// ⭐ CRITICAL: Only return null if NOT loading
if (user && !showLoadingScreen) {
  return null;
}
```

### 3. AuthContext Non-Interference (AuthContext.tsx)

**MUST PRESERVE THESE CHANGES:**

#### Registration In Progress Check

```typescript
// ⭐ CRITICAL: Skip redirects during registration
if (currentPathNormalized === "/register") {
  console.log(
    "[AuthContext] User on registration page, skipping redirect to let registration handle the flow",
  );
  return;
}

// ⭐ CRITICAL: Check for registration flag
const isRegistrationInProgress =
  sessionStorage.getItem("registrationInProgress") === "true";

if (isRegistrationInProgress) {
  console.log(
    "[AuthContext] Registration in progress, skipping redirect to prevent interference",
  );
  return;
}
```

#### Waiting for Organization State

```typescript
// ⭐ CRITICAL: Add this state
const [isWaitingForOrganization, setIsWaitingForOrganization] = useState(false);

// ⭐ CRITICAL: Export in context
isWaitingForOrganization,
```

#### New User Detection and Patience

```typescript
// ⭐ CRITICAL: Wait for organization data for new users
if (isNewUser && !organization && !isWaitingForOrganization) {
  console.log(
    "[AuthContext] New user detected but organization not loaded yet, starting wait...",
  );
  setIsWaitingForOrganization(true);
  return;
} else if (isNewUser && isWaitingForOrganization) {
  console.log("[AuthContext] Still waiting for new user organization data...");
  return;
}
```

### 4. Home Component Redirect Logic (Home.tsx)

**IMPORTANT TO PRESERVE:**

```typescript
// ⭐ CRITICAL: Simple, clean redirect logic
useEffect(() => {
  const checkRedirect = async () => {
    if (isLoading || !user || !organization) return;

    // Check if user needs to complete onboarding
    const onboardingMeta = organization.onboarding_meta as {
      completed?: boolean;
    } | null;
    if (!onboardingMeta?.completed) {
      console.log("[Home] User needs to complete onboarding, redirecting...");
      navigate("/user-onboarding", { replace: true });
      return;
    }

    // Check subscription status for payment redirect
    if (
      organization.subscription_status &&
      !["active", "trialing"].includes(organization.subscription_status)
    ) {
      console.log(
        "[Home] User needs active subscription, redirecting to pricing...",
      );
      navigate("/pricing", { replace: true });
      return;
    }
  };

  checkRedirect();
}, [user, organization, isLoading, navigate]);
```

## 🎯 EXPECTED USER FLOW AFTER CONFLICT RESOLUTION

1. **User clicks "Sign up"**
2. **Registration form shows** with calm "Getting ready..." initially
3. **User submits form**
4. **Registration page shows detailed loading steps**:
   - "Creating your account..."
   - "Setting up authentication..."
   - "Creating your organization..."
   - "Finalizing setup..."
   - "Loading your profile..."
   - "Preparing your workspace..."
   - "Almost ready..."
   - "Getting ready..." (2-second patient wait)
5. **Direct navigation to `/user-onboarding`** (NO `/` flash)
6. **Smooth onboarding experience**

## ⚠️ WHAT MUST NOT HAPPEN

- ❌ **NO flashing of home page (`/`)**
- ❌ **NO immediate redirects during registration loading**
- ❌ **NO competing redirect logic**
- ❌ **NO rushing between states**
- ❌ **NO jarring transitions**

## 🔧 CONFLICT RESOLUTION STRATEGY

### For src/App.tsx

- **Simple conflict**: Just add the missing StyleGuide import from main
- **Preserve**: All existing route structure

### For src/pages/Home.tsx

- **Keep our redirect logic** (the useEffect with checkRedirect)
- **Merge**: Any new analytics or UI features from main
- **Test**: Ensure onboarding redirect still works

### For supabase/data/remote_data.sql

- **Keep our data** if it includes industries table and essential data
- **Merge**: Any new data from main that doesn't conflict

## 🧪 VERIFICATION CHECKLIST

After resolving conflicts, **MUST TEST**:

1. ✅ **Registration Flow**:

   - Sign up shows detailed loading steps
   - No home page flash
   - Direct navigation to onboarding
   - 2-second patient wait before navigation

2. ✅ **Existing User Flow**:

   - Login works normally
   - Existing users redirect properly
   - Home page functionality intact

3. ✅ **Database Sync**:
   - All industries data present
   - Local development works
   - Remote sync functions

## 📋 FILES TO WATCH CAREFULLY

During conflict resolution, pay extra attention to:

1. **src/hooks/auth/useRegisterForm.ts** - Heart of patient registration
2. **src/contexts/AuthContext.tsx** - Critical redirect prevention logic
3. **src/pages/Register.tsx** - Loading state respect
4. **src/pages/Home.tsx** - Clean redirect logic
5. **All database sync scripts** - Essential data availability

## 🚀 FINAL OUTCOME

After successful conflict resolution:

- **Professional, patient registration experience**
- **No more flashing pages or jarring transitions**
- **Smooth, predictable user journey**
- **All existing functionality preserved**
- **New main branch features integrated**

---

**Remember**: The goal is a calm, professional user experience where the app takes its time to load properly instead of rushing and causing flashes. Every loading state should feel intentional and reassuring.
