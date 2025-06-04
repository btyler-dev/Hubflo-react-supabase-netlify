# 🔧 Step-by-Step Conflict Resolution Guide

## Pre-Resolution Setup

1. **Read the preservation guide first**:

   ```bash
   # Make sure you've read NAVIGATION_FUNCTIONALITY_PRESERVATION.md
   ```

2. **Backup your current branch**:
   ```bash
   git branch backup-navigation-functionality
   ```

## Step 1: Start the Merge

```bash
git merge origin/main --no-commit --no-ff
```

This will show conflicts in:

- `src/App.tsx`
- `src/pages/Home.tsx`
- `supabase/data/remote_data.sql`

## Step 2: Resolve src/App.tsx (Easy)

**Issue**: Missing StyleGuide import from main

**Solution**:

1. Open `src/App.tsx`
2. Find the conflict markers around the StyleGuide import
3. Keep BOTH imports - add the StyleGuide import from main:

```typescript
import ThankYouPage from "@/pages/ThankYouPage";
import StyleGuide from "@/pages/StyleGuide"; // ← ADD THIS LINE
import "./App.css";
```

4. Remove conflict markers
5. **Verify**: All existing routes are preserved

## Step 3: Resolve src/pages/Home.tsx (Critical)

**Issue**: Main branch has new analytics features that conflict with our redirect logic

**Strategy**: Keep OUR redirect logic, merge their analytics

### 3.1 Preserve Our Critical useEffect

```typescript
// ⭐ CRITICAL: Keep this exact useEffect at the top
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

### 3.2 Merge New Features

- **Accept**: New analytics imports and state
- **Accept**: New UI components from main
- **Accept**: Enhanced analytics functionality
- **Keep**: Our useAuth destructuring that includes `isWaitingForOrganization`

### 3.3 Verification Points

- ✅ Redirect logic still works for onboarding
- ✅ Analytics features are integrated
- ✅ No duplicate useEffects

## Step 4: Resolve supabase/data/remote_data.sql (Database)

**Issue**: Both branches modified the data file

**Strategy**:

1. **Check if our version has industries data**:

   ```sql
   -- Look for INSERT statements with industries
   INSERT INTO public.industries ...
   ```

2. **If our version has essential data**: Keep our version
3. **If main has additional data we need**: Merge carefully

**Safe approach**:

```bash
# Use our version (has industries and essential data)
git checkout --ours supabase/data/remote_data.sql
```

## Step 5: Final Verification

### 5.1 Check Critical Files Weren't Modified

```bash
# These files should remain exactly as we implemented
git diff HEAD~1 src/hooks/auth/useRegisterForm.ts
git diff HEAD~1 src/contexts/AuthContext.tsx
git diff HEAD~1 src/pages/Register.tsx
```

**Expected**: No changes to our implementation

### 5.2 Verify Imports and Dependencies

```bash
# Check for any missing imports
npm run build
```

### 5.3 Test the Flow

```bash
npm run dev
```

Test:

1. **Registration flow** - Should show patient loading
2. **No home page flash** - Direct navigation to onboarding
3. **Existing user login** - Should work normally

## Step 6: Commit the Resolution

```bash
# Add resolved files
git add src/App.tsx src/pages/Home.tsx supabase/data/remote_data.sql

# Commit the merge
git commit -m "resolve: merge main while preserving patient navigation functionality

- Add StyleGuide import from main
- Merge analytics features in Home.tsx while preserving redirect logic
- Keep database data with industries table
- Maintain all patient registration flow functionality
- Preserve AuthContext non-interference logic
- Ensure no home page flashing during signup"
```

## Step 7: Post-Merge Testing

### 7.1 Registration Flow Test

1. Go to `/register`
2. Fill out form and submit
3. **Verify**: Shows detailed loading steps
4. **Verify**: No flash of home page
5. **Verify**: Direct navigation to onboarding
6. **Verify**: 2-second patient wait before navigation

### 7.2 Existing User Test

1. Login with existing account
2. **Verify**: Normal redirect behavior
3. **Verify**: Analytics features work
4. **Verify**: Home page functionality intact

### 7.3 Database Test

```bash
# Check industries are available
npm run db:check
```

## 🚨 If Something Goes Wrong

### Rollback Strategy

```bash
# If registration flow is broken
git reset --hard backup-navigation-functionality
```

### Common Issues and Fixes

**Issue**: Home page still flashing

- **Check**: AuthContext has `registrationInProgress` check
- **Check**: Register.tsx has `showLoadingScreen` check

**Issue**: Registration gets stuck

- **Check**: All registration steps are present in enum
- **Check**: `waitForAuthContextData` function is complete

**Issue**: Onboarding redirect broken

- **Check**: Home.tsx has our `checkRedirect` useEffect
- **Check**: Organization onboarding_meta check is present

## ✅ Success Criteria

After successful resolution:

- ✅ No merge conflict markers in any file
- ✅ Build passes (`npm run build`)
- ✅ Registration shows patient loading (no home flash)
- ✅ Existing users work normally
- ✅ All analytics features from main are working
- ✅ Database has essential data (industries, etc.)

## 📞 If You Need Help

If any step fails or you're unsure:

1. **Stop immediately**
2. **Reference NAVIGATION_FUNCTIONALITY_PRESERVATION.md**
3. **Test the specific functionality that's broken**
4. **Consider reverting to backup and trying again**

---

**Remember**: The goal is preserving the patient, professional registration experience while gaining the new features from main. Take your time and test thoroughly!
