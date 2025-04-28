# Inbox Page Caching Implementation

**Created:** 2023-06-12
**Last Updated:** 2023-06-12

## Overview

This document describes the implementation of a caching mechanism for the inbox page to prevent unnecessary data reloading when users navigate away and then return to the inbox page.

## Problem

Originally, the inbox page was reloading all conversation data from the server every time the user returned to it, causing:

- Unnecessary network requests to the backend API
- Visible loading spinners on each return to the inbox
- Poor user experience with delays when navigating through the application
- Loss of scroll position and selected conversation state

The issue occurred because the React component was fully remounting on each navigation, triggering the useEffect hook that fetches data without any caching mechanism in place.

## Solution

Implemented a sessionStorage-based caching system in the `Inbox-new.tsx` component to:

1. **Store conversation data locally**

   - Save fetched conversations in sessionStorage
   - Add a timestamp to track cache freshness
   - Implement a Time-To-Live (TTL) mechanism

2. **Prioritize cached data**

   - Check for valid cached data before making API requests
   - Use cached data when available and not expired
   - Only fetch fresh data when cache is stale or missing

3. **Manual refresh option**

   - Added a refresh button for users to explicitly request fresh data
   - Implemented a forceRefresh state to bypass the cache when needed

4. **Keep cache in sync with real-time updates**
   - Update the cache when real-time events modify conversation data
   - Ensure cache and UI state remain consistent

## Key Decision Points

- **Use of sessionStorage vs localStorage**: We chose sessionStorage over localStorage to ensure that data persists only for the current browser session, which is appropriate for potentially sensitive inbox data.

- **Cache Invalidation Strategy**: We implemented a 5-minute TTL (Time-To-Live) for the cache as a balance between performance and data freshness. This timeframe ensures users don't see stale data for too long while still benefiting from the performance improvement.

- **Cache Structure**: We decided to store two separate items in sessionStorage:

  1. The actual conversation data
  2. A timestamp for determining cache staleness
     This separation makes the TTL logic cleaner and more maintainable.

- **Manual Refresh Mechanism**: We added a dedicated refresh button rather than relying solely on automatic cache invalidation to give users control over when they want to see the latest data.

## Code Patterns

```typescript
// Cache configuration
const INBOX_CACHE_KEY = 'inbox_conversations_cache';
const INBOX_CACHE_TIMESTAMP_KEY = 'inbox_conversations_timestamp';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds

// Helper function to save conversations to cache
const saveConversationsToCache = (data: Conversation[]) => {
    try {
        sessionStorage.setItem(INBOX_CACHE_KEY, JSON.stringify(data));
        sessionStorage.setItem(INBOX_CACHE_TIMESTAMP_KEY, Date.now().toString());
    } catch (error) {
        console.error('Error saving conversations to cache:', error);
    }
};

// Helper function to get conversations from cache
const getConversationsFromCache = (): { data: Conversation[] | null; isStale: boolean } => {
    try {
        const cachedData = sessionStorage.getItem(INBOX_CACHE_KEY);
        const timestamp = sessionStorage.getItem(INBOX_CACHE_TIMESTAMP_KEY);

        if (!cachedData || !timestamp) {
            return { data: null, isStale: true };
        }

        const isStale = Date.now() - parseInt(timestamp) > CACHE_TTL;
        return {
            data: JSON.parse(cachedData) as Conversation[],
            isStale
        };
    } catch (error) {
        console.error('Error retrieving conversations from cache:', error);
        return { data: null, isStale: true };
    }
};

// Cache-first data fetching strategy
useEffect(() => {
    const fetchConversations = async () => {
        try {
            // First check if we have a valid cache
            if (!forceRefresh) {
                const { data: cachedData, isStale } = getConversationsFromCache();

                if (cachedData && !isStale) {
                    console.log("Using cached conversations:", cachedData.length);
                    setConversations(cachedData);
                    setIsLoading(false);
                    return;
                }
            }

            // Continue with API fetch if cache is invalid
            // ...
        }
        // ...
    };
    // ...
}, [user, toast, forceRefresh]);
```

## Considerations for Future Development

1. **More Granular Caching**: Consider implementing separate caches for different conversation states (open vs. completed) to allow more targeted refreshes.

2. **Persisting Selected Conversation**: Enhance the caching to also remember which conversation was selected when returning to the inbox.

3. **Offline Support**: The current implementation could be extended to provide basic offline functionality by showing cached conversations when network is unavailable.

4. **Global Cache Management**: As the application grows, consider moving cache management to a central service or context provider to avoid duplication and ensure consistent cache policies.

5. **Cache Synchronization**: If multiple tabs are used, the current implementation does not synchronize cache between them. A more advanced implementation could use BroadcastChannel or Storage events to coordinate cache updates.

6. **Pagination Support**: The current implementation caches all conversations. If the list grows large, implement pagination with cache support for each page.

7. **Cleanup Strategy**: Implement a cleanup mechanism to clear outdated caches when users log out or remain inactive for long periods.

The caching implementation significantly improves the user experience by eliminating unnecessary loading states and reducing server load, while maintaining data freshness with appropriate invalidation strategies.
