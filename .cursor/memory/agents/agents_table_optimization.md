# Agents Table Optimization Memory

**Created:** 2024-05-15
**Last Updated:** 2024-05-15

## Overview

This document describes the optimization of agents table data fetching to improve performance through caching and more efficient API patterns.

## Implementation Details

### Before Optimization

- Each component (AgentList, AgentDetail) would directly query the Supabase database whenever needed
- Multiple redundant API calls were made, such as separate calls to fetch conversation counts
- No caching mechanism was in place, leading to repetitive data fetching
- The code for template agents used Edge Functions while regular agents used direct database queries

### After Optimization

1. **Centralized Service with Caching**:

   - Created a unified service in `templateService.ts` to handle both regular and template agents
   - Implemented a 5-minute cache for frequently accessed data
   - Added separate caches for different query patterns (basic fetches vs. filtered searches)

2. **Combined Data Fetching**:

   - Merged agent data fetching with conversation count fetching into a single function
   - Eliminated redundant database queries

3. **Cache Invalidation Strategy**:

   - Added `clearAllCaches()` function to invalidate caches when data is modified
   - Integrated cache clearing with all CRUD operations on agents (create, update, delete)
   - Implemented cache clearing in main components: AgentList, AgentDetail, and AgentForm

4. **Type Safety Improvements**:
   - Properly typed all response objects
   - Ensured consistent return formats with proper conversationCounts objects

## Key Code Patterns

### Template Service:

```typescript
// Cache for agents with expiry
let agentCache: AgentCache | null = null;
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

// Cache for specific search queries
const recentSearchCache: Map<
  string,
  {
    timestamp: number;
    result: {
      data?: unknown[];
      conversationCounts?: Record<string, number>;
      error?: unknown;
    };
  }
> = new Map();

export const fetchAgents = async (
  organizationId: string,
  params: { search?: string; includeConversationCounts?: boolean } = {}
) => {
  // Check cache first
  // Make database query if needed
  // Store results in cache
  // Return data with conversation counts
};
```

### Cache Invalidation:

```typescript
export const clearAllCaches = () => {
  templateAgentCache = null;
  agentCache = null;
  recentSearchCache.clear();
  console.log("[templateService] All caches cleared");
};
```

## Benefits

1. **Improved Performance**: Reduced redundant data fetching
2. **Reduced Database Load**: Fewer queries to the Supabase backend
3. **Faster UI**: Cached responses provide immediate data for the UI
4. **Unified Pattern**: Consistent approach for both regular and template agents
5. **Better Architecture**: Clear separation of concerns with dedicated data service

## Considerations for Future Development

1. **Pagination Support**: Add pagination for large agent collections
2. **Real-time Updates**: Consider Supabase real-time subscriptions for collaborative scenarios
3. **Cache Size Management**: Monitor and potentially adjust cache expiry based on usage patterns
4. **Prefetching**: Consider prefetching agent data on dashboard entry
5. **Performance Metrics**: Add timing measurements to monitor actual performance improvements

## Code Locations

- Main service implementation: `src/services/templateService.ts`
- Consumer components:
  - `src/pages/AgentList.tsx`
  - `src/pages/AgentDetail.tsx`
  - `src/components/agent/AgentForm.tsx`
