# Template UI Optimization

**Created:** 2023-12-20
**Last Updated:** 2023-12-20

## Overview

This document describes optimization strategies implemented to improve performance in the template management interface, focusing on two critical areas:

1. Preventing unnecessary template reloading when switching tabs
2. Implementing memoization in template service for improved API efficiency

## Problem Statement

### Initial Issues

1. **Template Reload on Tab Switch**:

   - Templates were completely reloaded (including API calls) whenever a user switched from the "My Agents" tab to the "Templates" tab and back
   - This created poor UX with visible loading spinners and delayed rendering
   - Each tab navigation caused redundant API calls, increasing server load

2. **Inefficient URL and Data Handling**:
   - Environment variables were being reprocessed on every service function call
   - No caching was implemented for template data, causing repeated network requests
   - Search operations triggered new API calls for every keystroke

## Implementation Details

### Component-Level Optimization (AgentList.tsx)

1. **Preventing Component Unmounting**:
   - Original approach: `TabsContent` unmounted inactive tab content
   - Solution: Replaced with conditionally displayed `div` elements:

```tsx
{
  /* Templates Tab Content - Always rendered but conditionally displayed */
}
<div
  className={`${activeTab === "templates" ? "block" : "hidden"}`}
  onFocus={() => {
    // Mark templates as loaded when this tab gains focus
    templatesLoadedRef.current = true;
  }}
>
  <TemplateAgentsList onSelect={handleTemplateSelect} />
</div>;
```

2. **Tracking Load State**:
   - Added reference to monitor template loading status:

```tsx
// Keep reference to whether templates have been loaded
const templatesLoadedRef = useRef(false);
```

3. **UI Cleanup**:
   - Removed redundant "Back to My Agents" button
   - Simplified conditional rendering:

```tsx
{
  activeTab === "my-agents" && (
    <Button
      onClick={() => setIsCreateDialogOpen(true)}
      disabled={!organization}
    >
      <Plus className="mr-2 h-4 w-4" />
      Create New Agent
    </Button>
  );
}
```

### Service-Level Memoization (templateService.ts)

1. **URL Processing Memoization**:
   - Implemented a closure to cache URL computation:

```typescript
const getSupabaseUrls = (() => {
  // Cache the computed values
  let supabaseUrl: string | undefined;
  let functionsUrl: string | undefined;
  let anonKey: string | undefined;

  return () => {
    // Return cached values if already computed
    if (supabaseUrl && functionsUrl && anonKey) {
      return { supabaseUrl, functionsUrl, anonKey };
    }

    // Compute values once
    supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    functionsUrl = supabaseUrl?.replace("supabase.co", "functions.supabase.co");
    anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    return { supabaseUrl, functionsUrl, anonKey };
  };
})();
```

2. **Template Data Caching**:
   - Added a simple cache with expiration for template data:

```typescript
// Cache for template agent data
interface TemplateCache {
  timestamp: number;
  data: Tables<"agents">[];
}

// Cache storage with 5-minute expiration
let templateAgentCache: TemplateCache | null = null;
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
```

3. **Search Query Caching**:
   - Implemented a Map-based cache for recent search queries:

```typescript
// Cache for API calls with specific search parameters
const recentSearchCache: Map<
  string,
  {
    timestamp: number;
    result: { data?: Tables<"agents">[]; error?: unknown };
  }
> = new Map();
```

4. **Cache Invalidation Strategy**:
   - Clear cache when templates are modified:

```typescript
// Clear the cache - useful when templates might have changed
export const clearTemplateCache = () => {
  templateAgentCache = null;
  recentSearchCache.clear();
  console.log("[templateService] Template cache cleared");
};
```

5. **Smart Cache Usage**:
   - Check cache before making API calls:

```typescript
// If we're fetching all templates (no search/category filter) and we have a valid cache, use it
const isBasicFetch =
  params.is_template === true && !params.search && !params.category;
if (
  isBasicFetch &&
  templateAgentCache &&
  Date.now() - templateAgentCache.timestamp < CACHE_EXPIRY_MS
) {
  console.log("[templateService] Using cached template agents");
  return { data: templateAgentCache.data };
}

// Check for recent identical search in cache
const cacheKey = JSON.stringify(params);
const cachedSearch = recentSearchCache.get(cacheKey);
if (cachedSearch && Date.now() - cachedSearch.timestamp < CACHE_EXPIRY_MS) {
  console.log("[templateService] Using cached search result");
  return cachedSearch.result;
}
```

## Client-Side Search Implementation

1. **State Management Update**:
   - Modified the template list component to handle filtering locally:

```typescript
const [allTemplates, setAllTemplates] = useState<Tables<"agents">[]>([]);
const [filteredTemplates, setFilteredTemplates] = useState<Tables<"agents">[]>(
  []
);
const [searchTerm, setSearchTerm] = useState("");

// Only fetch templates once on component mount
useEffect(() => {
  fetchTemplates();
}, []);

// Filter templates locally when search term changes
useEffect(() => {
  filterTemplates();
}, [searchTerm, allTemplates]);
```

2. **Local Filtering Logic**:
   - Implemented client-side filtering across multiple fields:

```typescript
const filterTemplates = () => {
  if (!searchTerm.trim()) {
    setFilteredTemplates(allTemplates);
    return;
  }

  const term = searchTerm.toLowerCase().trim();
  const filtered = allTemplates.filter((template) => {
    const titleMatch = template.title?.toLowerCase().includes(term);
    const descMatch = template.description?.toLowerCase().includes(term);
    const categoryMatch = template.category?.toLowerCase().includes(term);

    return titleMatch || descMatch || categoryMatch;
  });

  setFilteredTemplates(filtered);
};
```

## Key Decision Points

- **Component-Based vs. Framework Solution**

  - We chose a component-based approach rather than replacing the Tabs component because:
    - It's less invasive and works with the existing UI library
    - Doesn't require third-party dependencies
    - Simpler to implement and maintain

- **Memoization Strategy**

  - We chose function closure-based memoization for simplicity
  - Alternatives considered but rejected:
    - React.useMemo (not applicable in service modules)
    - Complex caching libraries (unnecessary complexity)

- **Cache Expiration**

  - 5-minute expiration was chosen as a balance between:
    - Keeping data fresh enough for accuracy
    - Avoiding unnecessary API calls
  - Cache is explicitly cleared on template modifications

- **Client-Side vs. Server-Side Search**
  - Client-side filtering was preferred because:
    - Total template count is likely small (< 100 templates)
    - Provides instant feedback
    - Reduces backend load
    - Works offline once templates are loaded

## Performance Improvements

1. **Network Request Reduction**:

   - Tab switching: 1 API call per switch → 0 API calls
   - Search: 1 API call per keystroke → 0 API calls
   - URL processing: Computed every call → Computed once

2. **User Experience Improvements**:

   - Eliminated loading spinners when switching tabs
   - Instant search results
   - Smoother navigation between tabs
   - Reduced perceived latency

3. **Resource Usage Reduction**:
   - Fewer DOM elements re-created
   - Lower network bandwidth consumption
   - Reduced server load

## Considerations for Future Development

1. **Potential React Query Integration**:

   - Could replace manual caching with React Query for better cache management
   - Would provide additional features like background refetching and window focus refetching

2. **Component Extraction**:

   - The non-unmounting tabs pattern could be extracted to a reusable component
   - Consider creating a `PersistentTabs` component that maintains child state

3. **Universal Memoization Helper**:

   - Create a generic memoization utility for service functions
   - Could standardize caching patterns across the application

4. **Performance Monitoring**:

   - Add metrics to measure actual performance improvements
   - Track cache hit rates to optimize expiration times

5. **Large Data Considerations**:
   - If template count grows very large, consider:
     - Pagination (both client and server-side)
     - Virtual scrolling for long lists
     - More sophisticated search indexing
