# Onboarding Expansion - Lead Generation Questions

**Created:** 2025-01-27
**Last Updated:** 2025-01-27

## Overview

Expanded the modern chat-based onboarding flow from 4 steps to 9 steps by adding 5 new questions focused on lead generation and business context. The expansion maintains the existing conversational interface with Lexi AI while gathering deeper insights about the user's business needs.

## New Questions Added

### 1. Lead Volume (Step 4)
- **Question**: "How many leads do you get from your website each month?"
- **Type**: Buttons (mono-select)
- **Options**: A few / Dozens / Hundreds!
- **Field**: `lead_volume` (type: `LeadVolume`)

### 2. Contact Methods (Step 5)
- **Question**: "How do leads usually contact you today? You can select multiple options."
- **Type**: Multi-select
- **Options**: Contact form / Phone calls / Emails / Live chat
- **Field**: `contact_methods` (type: `ContactMethod[]`)

### 3. Instant Answer Availability (Step 6)
- **Question**: "If a lead has a question, can they get an instant answer on your site?"
- **Type**: Buttons (mono-select)
- **Options**: Yes / No, they have to call or email
- **Field**: `instant_answer_available` (type: `InstantAnswerAvailable`)

### 4. CRM Systems (Step 7)
- **Question**: "Are you using a CRM and/or ticketing system? You can select multiple options."
- **Type**: Multi-select
- **Options**: No / HubSpot / Pipedrive / Zendesk / Salesforce / Zoho / GoHighLevel / Google Sheets, Airtable, Notion / Other
- **Field**: `crm_systems` (type: `CrmSystem[]`)

### 5. Daily Contact Volume (Step 8)
- **Question**: "How many emails, calls, or texts do you receive from clients per day?"
- **Type**: Buttons (mono-select)
- **Options**: A few / Dozens / Hundreds
- **Field**: `daily_contact_volume` (type: `DailyContactVolume`)

## Implementation Details

### Type System Updates

Added new types to `src/types/onboarding.types.ts`:
```typescript
export type LeadVolume = 'few' | 'dozens' | 'hundreds';
export type ContactMethod = 'contact_form' | 'phone_calls' | 'emails' | 'live_chat';
export type InstantAnswerAvailable = 'yes' | 'no';
export type CrmSystem = 'none' | 'hubspot' | 'pipedrive' | 'zendesk' | 'salesforce' | 'zoho' | 'gohighlevel' | 'google_sheets' | 'other';
export type DailyContactVolume = 'few' | 'dozens' | 'hundreds';
```

Extended `OnboardingProfile` interface with new fields:
```typescript
export interface OnboardingProfile {
  user_role?: UserRole;
  main_objectives?: MainObjective[];
  // New lead generation and business context fields
  lead_volume?: LeadVolume;
  contact_methods?: ContactMethod[];
  instant_answer_available?: InstantAnswerAvailable;
  crm_systems?: CrmSystem[];
  daily_contact_volume?: DailyContactVolume;
}
```

### Conversation Flow Updates

The `CONVERSATION_STEPS` array in `ModernOnboardingFlow.tsx` now contains 9 steps total:
1. Company Size (existing)
2. User Role (existing)
3. Main Objectives (existing)
4. Lead Volume (new)
5. Contact Methods (new)
6. Instant Answer Available (new)
7. CRM Systems (new)
8. Daily Contact Volume (new)
9. Referral Source (moved to last)

### Data Submission

Updated the `handleResponse` function to include all new fields when preparing onboarding data:
```typescript
const onboardingData = {
  company_size: newResponses.company_size as CompanySize,
  referral_source: newResponses.referral_source as ReferralSource,
  onboarding_profile: {
    user_role: newResponses.user_role as UserRole,
    main_objectives: Array.isArray(newResponses.main_objectives) 
      ? newResponses.main_objectives as MainObjective[]
      : [newResponses.main_objectives as MainObjective],
    // New fields
    lead_volume: newResponses.lead_volume as LeadVolume,
    contact_methods: Array.isArray(newResponses.contact_methods)
      ? newResponses.contact_methods as ContactMethod[]
      : [newResponses.contact_methods as ContactMethod],
    instant_answer_available: newResponses.instant_answer_available as InstantAnswerAvailable,
    crm_systems: Array.isArray(newResponses.crm_systems)
      ? newResponses.crm_systems as CrmSystem[]
      : [newResponses.crm_systems as CrmSystem],
    daily_contact_volume: newResponses.daily_contact_volume as DailyContactVolume,
  }
};
```

### UI/UX Considerations

1. **One Question at a Time**: Maintained the original clean interface showing only the current question
2. **Auto-advance**: After each response, automatically advances to the next question
3. **Back Navigation**: Allows going back to previous questions
4. **Progress Bar**: Shows progress through all 9 steps at the top
5. **Response Types**: Leveraged existing ResponseOptions component for all interaction types
6. **Multi-select Continue**: For multi-select questions, user must click "Continue" after selections

## Database Compatibility

All new fields are stored in the existing `onboarding_profile` JSONB column in the organizations table. No database migration was needed as the structure already supports flexible JSON data storage.

## Benefits

1. **Richer User Context**: Gather comprehensive information about lead generation needs
2. **Better AI Agent Configuration**: Use this data to customize AI agent behavior
3. **CRM Integration Planning**: Understand existing tools for future integrations
4. **Support Volume Understanding**: Gauge the scale of customer support needs
5. **Lead Channel Insights**: Know where leads come from to optimize agent placement

## Future Enhancements

1. **Dynamic Questions**: Could show different follow-up questions based on answers
2. **CRM-Specific Configuration**: If user selects a specific CRM, could ask for integration details
3. **Lead Quality Questions**: Could add questions about lead quality and conversion rates
4. **Industry-Specific Questions**: Could tailor questions based on business type
5. **Analytics Dashboard**: Use this data to show insights about similar businesses

## Testing Considerations

1. Test all possible paths through the 9-step flow
2. Verify multi-select combinations work correctly
3. Ensure back navigation maintains proper state
4. Test data persistence across page refreshes
5. Verify all data is properly saved to the database

## Multi-Select Fix (2025-01-27)

### Issue
Multi-select questions were auto-advancing immediately when selecting an option, instead of allowing users to select multiple options and then click "Continue".

### Solution
Added separate state tracking for multi-select values (`multiSelectValues`) to distinguish between:
1. Toggling individual options (updates state but doesn't advance)
2. Clicking the Continue button (advances to next question)

The fix checks if the incoming value array matches the current selection to determine if it's from the Continue button or just a toggle action.

### Implementation
- Added `multiSelectValues` state to track selections separately
- Modified `handleResponse` to check if it's a toggle or continue action
- Updated `ResponseOptions` props to use `multiSelectValues` for multi-select questions
- Enhanced `handleBack` to clear multi-select values when navigating back 