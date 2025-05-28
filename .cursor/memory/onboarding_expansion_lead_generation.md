# Onboarding Expansion - Lead Generation Questions

**Created:** 2025-01-27
**Last Updated:** 2025-01-27

## Overview

Expanded the modern chat-based onboarding flow from 4 steps to 10 steps by adding industry selection and 5 new lead generation questions. The expansion maintains the existing conversational interface with Lexi AI while gathering deeper insights about the user's business needs.

## New Questions Added

### 1. Industry Selection (Step 2)
- **Question**: "What industry is your business in?"
- **Type**: Select dropdown
- **Options**: Real Estate, Coaching, Consulting, Software, Financial Services, Healthcare, Education, Legal, Hospitality, Other
- **Field**: `industry` (stored as `industry_id` in organizations table)

### 2. Lead Volume (Step 5)
- **Question**: "How many leads do you get from your website each month?"
- **Type**: Buttons (mono-select)
- **Options**: A few / Dozens / Hundreds!
- **Field**: `lead_volume` (type: `LeadVolume`)

### 3. Contact Methods (Step 6)
- **Question**: "How do leads usually contact you today? You can select multiple options."
- **Type**: Multi-select
- **Options**: Contact form / Phone calls / Emails / Live chat
- **Field**: `contact_methods` (type: `ContactMethod[]`)

### 4. Instant Answer Availability (Step 7)
- **Question**: "If a lead has a question, can they get an instant answer on your site?"
- **Type**: Buttons (mono-select)
- **Options**: Yes / No, they have to call or email
- **Field**: `instant_answer_available` (type: `InstantAnswerAvailable`)

### 5. CRM Systems (Step 8)
- **Question**: "Are you using a CRM and/or ticketing system? You can select multiple options."
- **Type**: Multi-select
- **Options**: No / HubSpot / Pipedrive / Zendesk / Salesforce / Zoho / GoHighLevel / Google Sheets, Airtable, Notion / Other
- **Field**: `crm_systems` (type: `CrmSystem[]`)

### 6. Daily Contact Volume (Step 9)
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

Added industry to `OnboardingData`:
```typescript
export interface OnboardingData {
  company_size?: CompanySize;
  industry?: string; // Industry name from the industries table
  referral_source?: ReferralSource;
  onboarding_profile?: OnboardingProfile;
  onboarding_meta?: OnboardingMeta;
}
```

### Conversation Flow Updates

The `CONVERSATION_STEPS` array in `ModernOnboardingFlow.tsx` now contains 10 steps total:
1. Company Size (existing)
2. Industry (new)
3. User Role (existing)
4. Main Objectives (existing)
5. Lead Volume (new)
6. Contact Methods (new)
7. Instant Answer Available (new)
8. CRM Systems (new)
9. Daily Contact Volume (new)
10. Referral Source (moved to last)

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

// Industry is handled separately
if (newResponses.industry && organization?.id) {
  // Convert industry name to ID and update directly
}
```

### Industry Handling

The industry selection is handled separately from other onboarding data because:
1. Industry is a direct column on the organizations table (`industry_id`)
2. It's not part of the `onboarding_profile` JSONB field
3. The ModernOnboardingFlow component handles the industry update directly:
   - Collects the industry name from user selection
   - Converts the industry name to industry_id using industryService
   - Updates the organization's industry_id directly via Supabase

This approach keeps the OnboardingData type clean and focused only on fields that don't already exist as direct columns in the organizations table.

### UI/UX Considerations

1. **One Question at a Time**: Maintained the original clean interface showing only the current question
2. **Auto-advance**: After each response, automatically advances to the next question
3. **Back Navigation**: Allows going back to previous questions
4. **Progress Bar**: Shows progress through all 10 steps at the top
5. **Response Types**: Leveraged existing ResponseOptions component for all interaction types
6. **Multi-select Continue**: For multi-select questions, user must click "Continue" after selections

## Database Compatibility

- Industry is stored in the existing `industry_id` column in organizations table
- All other new fields are stored in the existing `onboarding_profile` JSONB column
- No database migration was needed as the structure already supports these fields

## Benefits

1. **Industry Context**: Helps tailor AI agent behavior based on industry
2. **Richer User Context**: Gather comprehensive information about lead generation needs
3. **Better AI Agent Configuration**: Use this data to customize AI agent behavior
4. **CRM Integration Planning**: Understand existing tools for future integrations
5. **Support Volume Understanding**: Gauge the scale of customer support needs
6. **Lead Channel Insights**: Know where leads come from to optimize agent placement

## Future Enhancements

1. **Dynamic Questions**: Could show different follow-up questions based on industry
2. **Industry-Specific Templates**: Could suggest agent templates based on selected industry
3. **CRM-Specific Configuration**: If user selects a specific CRM, could ask for integration details
4. **Lead Quality Questions**: Could add questions about lead quality and conversion rates
5. **Industry-Specific Questions**: Could tailor questions based on selected industry
6. **Analytics Dashboard**: Use this data to show insights about similar businesses

## Testing Considerations

1. Test all possible paths through the 10-step flow
2. Verify multi-select combinations work correctly
3. Ensure back navigation maintains proper state
4. Test data persistence across page refreshes
5. Verify all data is properly saved to the database
6. Confirm industry name to ID conversion works correctly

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

## Data Saving Fix (2025-01-27)

### Issue
Onboarding data was not being saved to the database. The data was only being collected and saved at the very end, which could result in data loss if the user didn't complete the flow.

### Root Causes
1. Data was only saved on the last step
2. The OnboardingContext expected a different number of steps than ModernOnboardingFlow had
3. Industry handling wasn't properly awaited

### Solution
Modified the `handleResponse` function to:
1. Save data incrementally after each step
2. Handle industry updates separately and immediately when that step is completed
3. Build partial OnboardingData objects based on collected responses
4. Save to database after each step to prevent data loss

### Implementation Details
- Industry is saved directly to `organizations.industry_id` when the industry step is completed
- Other fields are accumulated and saved to the appropriate columns/JSONB fields
- Each step's data is persisted immediately, making the flow more resilient
- The component works independently of OnboardingContext's step tracking

This approach ensures that even if a user abandons the onboarding midway, their partial data is preserved.

## Page Refresh & State Restoration Fix (2025-01-27)

### Issue
When users refreshed the page during onboarding:
1. They were taken back to the first step instead of their current progress
2. Their previous answers were not pre-selected in the form fields
3. The component always started with empty state

### Root Cause
The ModernOnboardingFlow component was not loading existing onboarding data from the organization when it mounted. It always initialized with:
- `currentStepIndex = 0`
- `responses = {}`
- `multiSelectValues = {}`

### Solution
Added comprehensive state restoration logic that:

1. **Loads existing data on mount**: Reads all onboarding data from the organization object
2. **Converts database format to UI format**: 
   - Maps `industry_id` back to industry name for the dropdown
   - Extracts profile data from the `onboarding_profile` JSONB field
   - Populates both single-select and multi-select values
3. **Calculates current step**: Determines which step the user should be on based on completed data
4. **Shows loading state**: Displays a loading screen while determining the current state

### Implementation Details

**Data Loading**:
- Company size, referral source loaded directly from organization fields
- Industry ID converted back to industry name using industryService
- Profile data extracted from onboarding_profile JSONB field
- Multi-select values populated for questions like main_objectives, contact_methods, crm_systems

**Step Calculation**:
- Finds the furthest completed step
- If not all steps are complete, positions user at the first incomplete step
- Ensures user continues from where they left off

**State Management**:
- Added `isLoading` state to prevent premature rendering
- Only starts the conversation animation after data is loaded
- Preserves all existing responses and multi-select values

**User Experience**:
- Shows "Loading your onboarding progress..." message during initialization
- Maintains the same visual design as other loading states
- Seamlessly transitions to the correct step with pre-filled data

This fix ensures that users can refresh the page at any point during onboarding and continue exactly where they left off with all their previous answers intact. 