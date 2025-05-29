# Authentication Type Safety and HMR Leakage Fixes

**Created:** 2024-12-19
**Last Updated:** 2024-12-19

## Overview
Critical fixes to resolve type safety issues and Hot Module Replacement (HMR) leakage in the authentication system.

## Issues Fixed

### 1. Hard-coded allowedFields Array
**Problem:** The `updateOrganization` function in `AuthContext.tsx` used a hard-coded array of allowed fields, creating maintenance burden and risk of schema drift.

**Solution:** Implemented type-safe field filtering using TypeScript utility types:
- Created `OrganizationUpdateFields` type from `TablesUpdate<"organizations">`  
- Defined `SensitiveOrganizationFields` union type for fields that should never be updated
- Used `Omit<OrganizationUpdateFields, SensitiveOrganizationFields>` for type-safe filtering
- Replaced hard-coded array with runtime filtering against sensitive fields list

**Benefits:**
- Type safety ensures fields are always valid according to database schema
- Automatic schema synchronization prevents drift
- Clear separation of sensitive vs. safe fields
- Compiler catches invalid field references

### 2. Module-level Variable HMR Leakage  
**Problem:** `visibilityChangeHandler` variable declared at module level in `useAuthMethods.ts` survived hot-module-reloads, causing duplicate event listeners to accumulate during development.

**Solution:** Moved handler management to hook scope:
- Replaced module-level variable with `useRef<(() => void) | null>(null)`
- Created `cleanupVisibilityHandler` function using `useCallback`
- Proper cleanup prevents listener accumulation
- Handler lifecycle now tied to hook instance, not module

**Benefits:**
- Eliminates memory leaks during development
- Prevents duplicate event listeners
- Proper cleanup on component unmount
- HMR-safe implementation

## Code Changes

### AuthContext.tsx
```typescript
// Type-safe utility types
type OrganizationUpdateFields = TablesUpdate<"organizations">;
type SensitiveOrganizationFields = 
  | 'stripe_customer_id' 
  | 'stripe_subscription_id' 
  | 'subscription_status'
  | 'is_super_admin'
  | 'current_period_end'
  | 'active_agents_count'
  | 'conversations_this_month'
  | 'conversations_reset_date'
  | 'files_count'
  | 'knowledge_items_count'
  | 'storage_usage_mb'
  | 'plan_id';

type SafeOrganizationUpdateFields = Omit<OrganizationUpdateFields, SensitiveOrganizationFields>;

// Runtime filtering with type safety
const safeData: Partial<SafeOrganizationUpdateFields> = {};
const sensitiveFields: Array<keyof Tables<"organizations">> = [
  'stripe_customer_id', 'stripe_subscription_id', 'subscription_status',
  'is_super_admin', 'current_period_end', 'active_agents_count', 
  'conversations_this_month', 'conversations_reset_date', 'files_count',
  'knowledge_items_count', 'storage_usage_mb', 'plan_id'
];
```

### useAuthMethods.ts
```typescript
// Hook-scoped handler management
const visibilityChangeHandlerRef = useRef<(() => void) | null>(null);

const cleanupVisibilityHandler = useCallback(() => {
  if (visibilityChangeHandlerRef.current) {
    document.removeEventListener("visibilitychange", visibilityChangeHandlerRef.current);
    visibilityChangeHandlerRef.current = null;
  }
}, []);
```

## Implementation Guidelines

1. **Type-safe Field Filtering**
   - Always derive allowed fields from database types
   - Use utility types to exclude sensitive fields  
   - Maintain explicit sensitive fields list for clarity
   - Never hard-code field names in arrays

2. **HMR-safe Event Management**
   - Use `useRef` for event handlers in hooks
   - Create cleanup functions with `useCallback`
   - Always remove listeners before adding new ones
   - Tie handler lifecycle to component/hook lifecycle

3. **Security Considerations**
   - Maintain clear separation between safe and sensitive fields
   - Document why fields are considered sensitive
   - Use runtime checks even with type safety
   - Log security-related filtering for monitoring

## Future Maintenance

1. **Adding New Organization Fields**
   - New safe fields automatically included via TypeScript types
   - Add to `SensitiveOrganizationFields` if sensitive
   - No need to modify hard-coded arrays

2. **Event Handler Patterns**
   - Follow the useRef + cleanup pattern for all global event listeners
   - Use AbortController for more complex scenarios
   - Always test HMR behavior in development

## Related Files
- `src/contexts/AuthContext.tsx` - Type-safe organization updates
- `src/hooks/auth/useAuthMethods.ts` - HMR-safe event handlers  
- `src/types/database.types.ts` - Source of truth for types 