# UI Behavior Rules

**Created:** 2025-01-27
**Purpose:** Governing rules for all UI behavior and user experience decisions

## 🚨 MANDATORY ENFORCEMENT

**CRITICAL**: All UI development work must strictly follow these rules. No exceptions.

### Agent Instructions

When working on any UI-related task, the agent MUST:

1. **Always reference** these rules before implementing any UI changes
2. **Validate** each implementation against the rules checklist
3. **Prioritize** user experience and interface consistency above all else
4. **Never** implement UI patterns that violate these established rules

**Rule Violations = Immediate Fix Required**

---

## Core Principles

### 1. **No Unnecessary Loading States** 🚨 CRITICAL

**Rule:** Never use loading states for simple, instant operations that don't require user feedback about processing time.

**Examples:**

- ❌ **WRONG**: Setting `setIsLoading(true)` for toggle switches, checkboxes, or simple form updates
- ✅ **CORRECT**: Only use loading states for operations that take >200ms or involve network requests that users need to wait for

**Implementation:**

```typescript
// ❌ DON'T DO THIS for simple toggles
const handleToggle = async (checked: boolean) => {
  setIsLoading(true); // This causes unnecessary UI reload/flicker
  await updateSetting(checked);
  setIsLoading(false);
};

// ✅ DO THIS instead
const handleToggle = async (checked: boolean) => {
  // Update UI immediately for responsive feel
  setLocalState(checked);

  try {
    await updateSetting(checked);
    // Show success feedback if needed
    toast.success("Setting updated");
  } catch (error) {
    // Revert on error
    setLocalState(!checked);
    toast.error("Failed to update setting");
  }
};
```

### 2. **Eliminate Double Borders** 🚨 CRITICAL

**Rule:** Never create double borders in UI components. Always check if a container already has a border before adding another.

**Examples:**

- ❌ **WRONG**: Adding `border` class to a form inside a modal that already has borders
- ✅ **CORRECT**: Remove redundant borders to create clean, professional interfaces

### 3. **Optimistic UI Updates**

**Rule:** For user interactions, update the UI immediately and handle errors gracefully rather than making users wait.

**Implementation Pattern:**

```typescript
const handleUserAction = async (newValue: any) => {
  // 1. Update UI immediately
  setLocalState(newValue);

  try {
    // 2. Sync with backend
    await apiCall(newValue);
  } catch (error) {
    // 3. Revert on failure with clear error message
    setLocalState(previousValue);
    showErrorFeedback(error);
  }
};
```

### 4. **Consistent Loading Patterns**

**Rule:** When loading states are necessary, use them consistently across the application.

**Guidelines:**

- Use skeleton loaders for content that's loading
- Use spinner overlays for actions that block the entire interface
- Use inline spinners for button actions that take time
- Never show loading for <200ms operations

### 5. **Responsive Feedback**

**Rule:** Every user action must have immediate visual feedback.

**Examples:**

- Button press states (hover, active, disabled)
- Form validation (immediate, not on submit)
- Toggle switches that respond instantly
- Clear success/error states

### 6. **Error Handling Standards**

**Rule:** All errors must be handled gracefully with clear, actionable messages.

**Implementation:**

```typescript
// ✅ Good error handling
try {
  await riskyOperation();
  toast.success("Operation completed successfully");
} catch (error) {
  console.error("Operation failed:", error);
  toast.error("Failed to complete operation. Please try again.");
  // Revert any optimistic updates
}
```

### 7. **Form Behavior Standards**

**Rule:** Forms must be intuitive and provide clear validation feedback.

**Requirements:**

- Real-time validation (not just on submit)
- Clear error messages next to relevant fields
- Disabled submit buttons when form is invalid
- Loading states only for actual submission, not validation

### 8. **Modal and Dialog Standards**

**Rule:** Modals must have consistent behavior and clear interaction patterns.

**Requirements:**

- Always closeable via ESC key or click outside
- Clear primary and secondary actions
- No nested modals unless absolutely necessary
- Proper focus management

### 9. **Animation and Transition Guidelines**

**Rule:** Use animations to enhance UX, not distract from it.

**Guidelines:**

- Keep animations under 300ms for UI feedback
- Use easing functions for natural feel
- Avoid animations that delay user actions
- Provide reduced motion options

### 10. **Performance Standards**

**Rule:** UI must remain responsive under all conditions.

**Requirements:**

- No blocking operations on the main thread
- Debounce search inputs and frequent updates
- Virtualize long lists
- Lazy load non-critical content

## Validation Checklist

Before implementing any UI component or behavior, verify:

- [ ] Does this operation need a loading state? (>200ms rule)
- [ ] Are there any double borders or redundant styling?
- [ ] Does the user get immediate feedback for their action?
- [ ] Are errors handled gracefully with clear messages?
- [ ] Is the interaction pattern consistent with the rest of the app?
- [ ] Does this work well on mobile devices?
- [ ] Is the component accessible (keyboard navigation, screen readers)?

## Implementation Process

For every UI task:

1. **Read** these UI Behavior Rules first
2. **Plan** implementation according to the rules
3. **Implement** following the established patterns
4. **Validate** against the rules checklist
5. **Test** for responsive behavior and error scenarios

## Examples of Rule Violations to Avoid

### ❌ Common Anti-Patterns

```typescript
// Anti-pattern 1: Unnecessary loading for simple operations
const handleSimpleToggle = async (value) => {
  setLoading(true); // DON'T DO THIS
  await updateToggle(value);
  setLoading(false);
};

// Anti-pattern 2: Double borders
<div className="border rounded-lg">
  <form className="border p-4"> {/* Redundant border */}
    ...
  </form>
</div>

// Anti-pattern 3: No error handling
const handleSubmit = async (data) => {
  await submitForm(data); // What if this fails?
  // No error handling = bad UX
};
```

### ✅ Correct Implementations

```typescript
// Correct 1: Responsive toggle without loading
const handleToggle = async (value) => {
  setLocalValue(value); // Immediate UI update
  try {
    await updateToggle(value);
    toast.success("Updated successfully");
  } catch (error) {
    setLocalValue(!value); // Revert on error
    toast.error("Update failed");
  }
};

// Correct 2: Clean styling without double borders
<div className="border rounded-lg">
  <form className="p-4"> {/* No redundant border */}
    ...
  </form>
</div>

// Correct 3: Proper error handling
const handleSubmit = async (data) => {
  try {
    setSubmitting(true);
    await submitForm(data);
    toast.success("Form submitted successfully");
    onSuccess();
  } catch (error) {
    console.error("Submission failed:", error);
    toast.error("Failed to submit form. Please try again.");
  } finally {
    setSubmitting(false);
  }
};
```

---

**Remember: These rules exist to create a professional, responsive, and user-friendly interface. Every UI decision should prioritize user experience and interface consistency.**
