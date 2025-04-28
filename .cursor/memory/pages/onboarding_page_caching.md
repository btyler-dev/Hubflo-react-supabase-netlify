# Onboarding Page Loading Optimization

**Created:** 2023-06-12
**Last Updated:** 2023-06-12

## Overview

This document describes the implementation of a caching mechanism for the onboarding page to prevent unnecessary loading screens when users navigate away and then return to the onboarding page.

## Problem

Originally, the onboarding page displayed a loading screen with "Preparing your workspace..." messages every time a user navigated to it, causing:

- Poor user experience with repeated loading screens
- Unnecessary visual delays when navigating back to the onboarding page
- Inconsistent perceived performance across the application

The issue occurred because the component was always initializing with `initialLoading: true` and showing the loading screen while it verified the authentication state, regardless of whether the user had already visited the page.

## Solution

Implemented a sessionStorage-based caching system in the `Onboarding.tsx` component to:

1. **Track page visits**

   - Store a timestamp in sessionStorage when the user visits the onboarding page
   - Check if the page has been visited recently before showing loading screens

2. **Skip loading screens for repeat visits**

   - Bypass the "Preparing workspace..." loading screen on subsequent visits
   - Only show loading screens on first visit or after cache expiration

3. **Implement cache timeout**
   - Set a 30-minute cache timeout to ensure the loading sequence eventually refreshes
   - Balance between performance optimization and ensuring fresh data

## Key Decision Points

- **Use of sessionStorage**: We chose sessionStorage to store the page visitation state to ensure it persists only for the current browser session, as this information does not need to persist long-term.

- **30-Minute Cache Timeout**: We implemented a 30-minute timeout for the cache, which provides a good balance between optimized performance and ensuring users eventually get a fresh load of the page.

- **Maintaining First-Visit Experience**: We preserved the full loading sequence for first-time visitors to maintain the polished onboarding experience while optimizing for returning visitors.

- **Error Handling**: We implemented robust error handling around sessionStorage operations to gracefully handle potential issues in private browsing modes or when storage quotas are exceeded.

## Code Patterns

```typescript
// Cache key for sessionStorage
const ONBOARDING_VISITED_KEY = "onboarding_already_visited";
const ONBOARDING_CACHE_TIMEOUT = 30 * 60 * 1000; // 30 minutes

// Helper function to check if we've recently visited the onboarding page
const checkAlreadyVisited = (): boolean => {
  try {
    const visitedData = sessionStorage.getItem(ONBOARDING_VISITED_KEY);
    if (!visitedData) return false;

    const { timestamp } = JSON.parse(visitedData);
    // Check if the cached data is still valid (within 30 minutes)
    return Date.now() - timestamp < ONBOARDING_CACHE_TIMEOUT;
  } catch (error) {
    console.error("Error checking onboarding visited status:", error);
    return false;
  }
};

// Helper function to mark the onboarding page as visited
const markAsVisited = (): void => {
  try {
    sessionStorage.setItem(
      ONBOARDING_VISITED_KEY,
      JSON.stringify({ timestamp: Date.now() })
    );
  } catch (error) {
    console.error("Error saving onboarding visited status:", error);
  }
};

// Modified page loading logic in useEffect
useEffect(() => {
  const checkPageReady = async () => {
    // Check if we've already visited the page in this session
    const alreadyVisited = checkAlreadyVisited();

    // If we're still loading auth, wait
    if (authLoading) return;

    // If we have user data and all dependencies loaded, mark as ready
    if (user) {
      // If we've already visited this page, skip the loading screen
      if (alreadyVisited) {
        setPageReady(true);
        setInitialLoading(false);
      } else {
        // First time visiting, show loading screen briefly
        await new Promise((resolve) => setTimeout(resolve, 500));
        setPageReady(true);
        setInitialLoading(false);

        // Mark this page as visited for future navigations
        markAsVisited();
      }
      // Rest of the code...
    }
  };

  checkPageReady();
}, [authLoading, user, location.state, toast]);
```

## Considerations for Future Development

1. **Global Caching Strategy**: Consider implementing a global caching strategy for all pages that show loading screens, to ensure consistent behavior across the application.

2. **Centralized Cache Management**: Extract this caching logic into a reusable custom hook (e.g., `usePageLoadingCache`) that could be used by multiple components.

3. **User Preferences**: Consider allowing users to control whether they want to see loading animations, which could be stored in their profile preferences.

4. **Page-Specific Cache Durations**: Different pages might benefit from different cache durations based on their content update frequency.

5. **Dynamic Loading Messages**: For pages that must show loading screens, consider dynamically selecting loading messages based on the user's progress in the application.

6. **Analytics Integration**: Add analytics to track how often users see loading screens to further optimize the user experience.

The caching implementation significantly improves the user experience by removing unnecessary loading screens during normal navigation through the application, making the application feel more responsive and professional.
