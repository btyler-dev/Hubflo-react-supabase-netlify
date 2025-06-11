# User Session Management Testing Plan

## Overview

This document outlines comprehensive testing strategies for the new user session management system, including manual testing procedures, automated testing tools, and validation criteria.

## Quick Start Testing

### Development Console Testing

1. **Open browser console** in development environment
2. **Access testing utilities**:

   ```javascript
   // Run all session tests
   await quickTests.runAll();

   // Test individual components
   await quickTests.testLogout();
   await quickTests.testUserChange();
   quickTests.testStorage();

   // Debug current session state
   quickTests.getDebugInfo();
   ```

3. **Create test scenarios**:

   ```javascript
   // Create data pollution for testing
   quickTests.createPollution();

   // Clean up test data
   quickTests.cleanPollution();
   ```

## Manual Testing Scenarios

### Scenario 1: Basic Logout Cleanup

**Objective**: Verify that logout properly clears all user-specific data

**Steps**:

1. Login as User A
2. Navigate through the app to generate cache data
3. Check console: `quickTests.getDebugInfo()`
4. Note the user-scoped storage keys
5. Logout
6. Check console again: `quickTests.getDebugInfo()`
7. **Expected**: No user-scoped storage keys remain

### Scenario 2: User Switching

**Objective**: Verify that switching between users properly isolates data

**Steps**:

1. Login as User A (userA@test.com)
2. Create some conversations, view agents
3. Note current data: `quickTests.getDebugInfo()`
4. Logout
5. Login as User B (userB@test.com)
6. **Expected**: User B should not see any of User A's data
7. **Expected**: No cached conversations, agents, or user-specific data from User A

### Scenario 3: Session Persistence After Refresh

**Objective**: Ensure that page refresh doesn't break session isolation

**Steps**:

1. Login as User A
2. Perform actions to populate cache
3. Refresh the page
4. **Expected**: User A's data should persist correctly
5. Logout and login as User B
6. **Expected**: User B should not see User A's cached data

### Scenario 4: Public Chat Session Isolation

**Objective**: Test public chat user switching

**Steps**:

1. Open public chat for Agent X
2. Fill out form as User A, start conversation
3. Check localStorage: Look for `agent_chat_user_` keys
4. Close tab/incognito window
5. Open public chat for same Agent X in new session
6. Fill out form as User B
7. **Expected**: User B should not see User A's conversation or form data

### Scenario 5: Admin User Switching

**Objective**: Test admin data isolation

**Steps**:

1. Login as Admin User A
2. View admin dashboard, vector stores, etc.
3. Note cached admin data
4. Logout
5. Login as Admin User B (different organization)
6. **Expected**: User B should not see cached data from User A's organization

## Automated Testing

### Unit Tests

```javascript
// Example Jest tests
describe("User Session Manager", () => {
  test("should detect user changes correctly", async () => {
    const result = await sessionTester.testUserChangeDetection();
    expect(result.passed).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test("should clean up storage on logout", async () => {
    const result = await sessionTester.testLogoutCleanup();
    expect(result.passed).toBe(true);
    expect(result.details.userScopedDataRemaining).toHaveLength(0);
  });

  test("should categorize storage keys correctly", () => {
    const result = sessionTester.testStorageCategorization();
    expect(result.passed).toBe(true);
  });
});
```

### Integration Tests

```javascript
// Example Cypress/Playwright tests
describe("Multi-User Session Isolation", () => {
  it("should isolate data between different users", () => {
    // Login as User A
    cy.login("userA@test.com", "password");

    // Create test data
    cy.visit("/agents");
    cy.get('[data-cy="agent-card"]').should("have.length.gt", 0);

    // Store reference to User A's data
    cy.window().then((win) => {
      cy.wrap(win.quickTests.getDebugInfo()).as("userAData");
    });

    // Logout
    cy.logout();

    // Login as User B
    cy.login("userB@test.com", "password");

    // Verify User B doesn't see User A's data
    cy.get('[data-cy="agent-card"]').should("not.exist");

    // Verify cache isolation
    cy.window().then((win) => {
      const userBData = win.quickTests.getDebugInfo();
      expect(userBData.userScopedLocalStorage).to.have.length(0);
    });
  });
});
```

## Performance Testing

### Cache Performance Impact

**Objective**: Ensure session management doesn't negatively impact performance

**Test Cases**:

1. **Login Performance**: Measure login time with/without session cleanup
2. **Memory Usage**: Monitor memory consumption during user switching
3. **Cache Effectiveness**: Verify that necessary data is still cached appropriately

**Tools**:

```javascript
// Performance monitoring
console.time("login-with-cleanup");
await signIn(email, password);
console.timeEnd("login-with-cleanup");

// Memory usage
console.log("Memory usage:", performance.memory);
```

## Testing Checklist

### Pre-Deployment Checklist

- [ ] All automated tests pass
- [ ] Manual logout cleanup verified
- [ ] User switching scenarios tested
- [ ] Public chat isolation confirmed
- [ ] Admin panel data isolation verified
- [ ] Performance impact within acceptable limits
- [ ] No console errors during session operations
- [ ] React Query cache properly managed
- [ ] Service caches appropriately cleared
- [ ] Storage cleanup comprehensive

### Browser Compatibility Testing

Test across:

- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] Mobile browsers (iOS Safari, Chrome Mobile)

### Edge Cases Testing

- [ ] **Network interruption during logout**: Verify partial cleanup handling
- [ ] **Multiple tabs open**: Test session synchronization across tabs
- [ ] **Incognito mode**: Verify proper session isolation
- [ ] **Local storage full**: Test graceful degradation
- [ ] **JavaScript disabled**: Basic functionality maintained

## Debugging Failed Tests

### Common Issues and Solutions

1. **User-scoped data persisting after logout**

   - Check storage key patterns in `userSessionManager.ts`
   - Verify cleanup function execution
   - Look for uncaught exceptions during cleanup

2. **User change not detected**

   - Verify user ID comparison logic
   - Check session storage persistence
   - Ensure proper timing of session updates

3. **React Query cache not clearing**
   - Verify query key patterns match actual queries
   - Check `queryClient` availability
   - Look for query invalidation errors

### Debug Commands

```javascript
// Get detailed session state
const debug = sessionTester.getDebugReport();
console.table(debug.sessionManager);

// Test specific cleanup operations
await userSessionManager.performLogout();

// Analyze storage patterns
const keys = Object.keys(localStorage);
keys.forEach((key) => {
  console.log(
    key,
    "User-scoped:",
    userSessionManager.isUserScopedStorageKey(key),
  );
});
```

## Monitoring in Production

### Metrics to Track

1. **Session cleanup success rate**
2. **User switching frequency**
3. **Storage cleanup errors**
4. **Performance impact metrics**
5. **User experience issues related to session management**

### Error Logging

```javascript
// Custom error tracking for session management
window.addEventListener("error", (event) => {
  if (event.error && event.error.message.includes("SessionManager")) {
    // Log session management specific errors
    analytics.track("session_management_error", {
      error: event.error.message,
      stack: event.error.stack,
      userAgent: navigator.userAgent,
    });
  }
});
```

## Rollback Plan

If session management issues are discovered in production:

1. **Immediate**: Disable automatic session cleanup via feature flag
2. **Short-term**: Fall back to basic logout (auth only)
3. **Medium-term**: Fix identified issues and re-enable with additional monitoring
4. **Long-term**: Implement more robust session management based on learnings

## Success Criteria

The session management system is considered successful when:

1. **Zero data leakage** between user sessions
2. **Performance impact < 10%** on login/logout operations
3. **User experience** seamless and unnoticeable
4. **No increase** in user-reported session-related issues
5. **All automated tests** consistently passing
6. **Manual testing scenarios** all verified across browsers

---

## Implementation Phases

### Phase 1: Core Infrastructure ✅

- [x] User Session Manager service
- [x] React hook integration
- [x] AuthContext integration
- [x] Testing utilities

### Phase 2: Testing and Validation

- [ ] Comprehensive manual testing
- [ ] Automated test implementation
- [ ] Performance testing
- [ ] Cross-browser validation

### Phase 3: Production Deployment

- [ ] Feature flag implementation
- [ ] Monitoring setup
- [ ] Gradual rollout
- [ ] User feedback collection

### Phase 4: Optimization

- [ ] Performance optimizations
- [ ] Additional edge case handling
- [ ] Enhanced debugging tools
- [ ] Long-term monitoring
