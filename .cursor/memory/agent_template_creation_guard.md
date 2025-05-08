# Agent Template Creation Guard Memory Document

**Created:** 2024-06-09
**Last Updated:** 2024-06-09

## Overview

This document describes the fix and reasoning for preventing double agent creation when a user selects "Use template" on the /agents page. Previously, a bug could cause two agents to be created from a single user action.

## Implementation Details

- The bug was caused by the agent creation logic in `AgentCreate.tsx` running more than once, due to React 18 Strict Mode double-invoking effects or possible double navigation.
- The solution is to use a `useRef` guard (`hasCreated`) to ensure the agent creation logic only runs once per mount, regardless of how many times the effect is triggered.
- This prevents duplicate agents from being created from a single template selection.

## Key Decision Points

- Decision 1: Use a `useRef` guard instead of state, as refs persist across renders but do not cause re-renders, making them ideal for effect guards.
- Decision 2: Guard at the effect level in `AgentCreate.tsx` rather than only debouncing the button, to cover all sources of double invocation (including React Strict Mode and navigation issues).

## Code Patterns

```typescript
const hasCreated = useRef(false);

useEffect(() => {
  if (hasCreated.current) return;
  hasCreated.current = true;
  // ... agent creation logic ...
}, [templateData, user, organization, navigate, toast]);
```

## Considerations for Future Development

- If agent creation logic is refactored or moved, ensure a similar guard is in place to prevent duplicate side effects.
- Consider also disabling the "Use template" button after the first click for improved UX, but the effect guard is the primary fix.
- Be aware that React Strict Mode double-invokes effects only in development, but this guard is still best practice for all environments.
