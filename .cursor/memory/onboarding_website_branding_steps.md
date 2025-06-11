# Onboarding Website and Branding Steps Addition

**Created:** 2025-01-25
**Last Updated:** 2025-01-25

## Overview
Added two new steps to the onboarding flow to collect website information and branding preferences (brand color and logo) from users during the signup process. Also implemented several UX improvements for better user experience.

## New Steps Added

### Step 11: Website Collection
- **Purpose**: Collect user's website URL to train their AI agent with business information
- **Type**: Text input
- **Features**:
  - Auto-prepopulation based on email domain (if not gmail, yahoo, outlook, etc.)
  - Example: `hakim@hubflo.com` → prepopulates `https://hubflo.com`
  - User can modify the prepopulated value
  - **Continue button** to advance to next step
  - Saves directly to `organizations.website` field

### Step 12: Branding Setup
- **Purpose**: Collect brand color and logo for organization branding
- **Type**: Custom branding component
- **Features**:
  - Color picker (reuses `ColorPicker` component from organization settings)
  - Logo upload with **immediate preview** functionality
  - **Circular logo display** (40x40 size, 15% bigger than before)
  - **Continue button** to advance to next step
  - Saves brand_color to `organizations.brand_color`
  - Uploads logo to Supabase Storage and saves URL to `organizations.logo_url`

## UX Improvements Implemented

### 1. Immediate Logo Preview
- **Problem**: Users couldn't see their uploaded logo immediately in the onboarding flow
- **Solution**: Added `logo_preview_url` state that creates an immediate preview using `URL.createObjectURL()`
- **Implementation**:
  ```typescript
  // Create preview URL when file is selected
  if ('logo_file' in value && value.logo_file && value.logo_file.size > 0) {
    const previewUrl = URL.createObjectURL(value.logo_file);
    updatedBrandingData.logo_preview_url = previewUrl;
  }
  
  // Use preview URL in ImageUpload component
  previewUrl={brandingData?.logo_preview_url || brandingData?.logo_url || null}
  ```
- **Memory Management**: Added cleanup to prevent memory leaks by revoking object URLs on unmount

### 2. Circular Logo Display
- **Change**: Updated logo display from square to circular in both onboarding and organization settings
- **Size**: Increased from 32x32 (h-32 w-32) to 40x40 (h-40 w-40) - approximately 15% bigger
- **Styling**: Added `rounded-full overflow-hidden` classes
- **Rationale**: Aligns with how logos are displayed as circles in the chat interface

### 3. Reduced Chat Bubble Font Size
- **Change**: Reduced font size from `text-lg` (18px) to `text-base` (16px)
- **Location**: `src/components/onboarding/ChatBubble.tsx`
- **Rationale**: Better readability and less overwhelming for users during onboarding

### 4. Hidden Referral Source Step
- **Change**: Temporarily removed the "How did you hear about us?" step
- **Implementation**: Commented out the step in `CONVERSATION_STEPS` array
- **Rationale**: Streamlines the onboarding flow, can be easily restored later
- **Total Steps**: Reduced from 12 to 11 steps

## Technical Implementation

### New Types Added
```typescript
// Added to onboarding.types.ts - no new types needed as these use existing organization fields
```

### Component Updates

#### ModernOnboardingFlow.tsx
1. **New Interface Properties**:
   - Extended `ConversationStep` interface to support `'text'` and `'branding'` types
   - Added `placeholder?: string` for text inputs

2. **New State Variables**:
   ```typescript
   const [websiteText, setWebsiteText] = useState('');
   const [brandingData, setBrandingData] = useState<{
     brand_color?: string;
     logo_file?: File | null;
     logo_url?: string;
     logo_preview_url?: string;
   }>({
     brand_color: '#3b82f6',
     logo_file: null,
     logo_url: null,
     logo_preview_url: null
   });
   ```

3. **Domain Extraction Utility**:
   ```typescript
   const getDomainFromEmail = (email: string): string | null => {
     // Extracts domain from email and prepends https://
     // Skips common email providers (gmail, yahoo, outlook, etc.)
   }
   ```

4. **Data Loading Logic**:
   - Loads existing website from `organization.website`
   - Loads existing branding from `organization.brand_color` and `organization.logo_url`
   - Prepopulates website field from email domain if no existing website

5. **Response Handling**:
   - Text input: Updates `websiteText` state, doesn't auto-advance
   - Branding input: Updates `brandingData` state, doesn't auto-advance
   - Both require explicit "Continue" button click to advance

6. **Data Saving**:
   - Website: Saves directly to `organizations.website`
   - Branding: Saves `brand_color` to `organizations.brand_color`
   - Logo: Uploads to Supabase Storage (`organization_assets/organizations/{org_id}/`) and saves URL

#### ResponseOptions.tsx
1. **New Interface Properties**:
   ```typescript
   interface ResponseOptionsProps {
     // ... existing props
     textValue?: string;
     brandingData?: {
       brand_color?: string;
       logo_file?: File | null;
       logo_url?: string;
       logo_preview_url?: string;
     };
   }
   ```

2. **New Render Logic**:
   - **Text Type**: Renders `Input` component with Continue button
   - **Branding Type**: Renders `ColorPicker` and `ImageUpload` components with Continue button

### File Upload Implementation
- Uses Supabase Storage bucket: `image_library`
- Upload path: `organization_assets/organizations/{organization_id}/{filename}`
- Generates unique filenames with random suffix
- Handles file extensions properly
- Gets public URL after upload

## Integration Points

### Existing Components Reused
1. **ColorPicker** (`src/components/settings/ColorPicker.tsx`)
   - Used for brand color selection
   - Same component used in organization settings

2. **ImageUpload** (`src/components/common/ImageUpload.tsx`)
   - Used for logo upload with preview
   - Handles file selection and preview display

### Database Schema
- Uses existing `organizations` table fields:
  - `website` (text)
  - `brand_color` (text)
  - `logo_url` (text)
- No new database migrations required

## User Experience Flow

1. **Website Step**:
   - User sees text input with prepopulated domain (if applicable)
   - Can edit the URL as needed
   - Clicks "Continue" to proceed
   - Data saves to organization immediately

2. **Branding Step**:
   - User sees color picker (defaults to blue #3b82f6)
   - User can upload logo with instant preview
   - Clicks "Continue" to proceed
   - Color and logo save to organization immediately

## Error Handling

1. **Logo Upload Errors**:
   - Catches upload errors and logs them
   - Continues with color-only update if logo upload fails
   - User experience not blocked by upload failures

2. **Domain Extraction Errors**:
   - Gracefully handles invalid email formats
   - Falls back to empty text input if extraction fails

## Benefits

1. **Agent Training**: Website URL enables better AI agent training with business-specific content
2. **Brand Consistency**: Collected branding applies across the entire platform
3. **User Experience**: Seamless integration with existing onboarding flow
4. **Data Reuse**: Branding data used in organization settings and throughout the app

## Future Considerations

1. **Website Validation**: Could add URL validation to ensure proper format
2. **Logo Size Limits**: Could add file size restrictions for logo uploads
3. **Brand Color Presets**: Could offer predefined color palettes for common industries
4. **Website Crawling**: Could implement automatic website content extraction for agent training

## Testing Notes

- Test with various email domains (business vs. personal)
- Test logo upload with different file types and sizes
- Test state persistence on page refresh
- Test back navigation from these steps
- Test completion flow after adding new steps

## Critical Fixes Applied (2025-01-25)

### Website Step Timing Issue Fix
**Problem**: Users were missing organization setup loading states and error messages because the UI was advancing to the next step before the organization setup completed.

**Root Cause**: In `handleTextSubmission`, the organization setup was happening AFTER calling `saveStepData()`, which immediately advanced the UI to the next step.

**Solution**: Moved organization setup logic to execute BEFORE calling `saveStepData()`:
1. Handle organization setup first (website save + brand data fetch)
2. Show proper loading states with `isSettingUpOrganization`
3. Wait for completion before advancing to next step
4. Remove redundant website save in `saveStepData` function

**Benefits**:
- Users now see "Setting up your organization..." loading message
- Error messages are properly displayed if organization setup fails
- Better UX with proper feedback timing
- Eliminates redundant database operations

**Code Changes**:
- Modified `handleTextSubmission` in `ModernOnboardingFlow.tsx`
- Moved organization setup before `saveStepData()` call
- Updated `saveStepData` to skip redundant website save for website step 

### Continue Button Implementation
Both text and branding input types now include Continue buttons to allow users to advance to the next step:

```typescript
// ResponseOptions.tsx - Continue button for text input
<button 
  className="w-full bg-[#ecb22d] hover:bg-[#d9a429] text-white font-normal p-3 rounded-lg transition-all duration-200"
  onClick={() => onSelect({ continue: true })}
>
  Continue
</button>

// Updated interface to support continue property
interface ResponseOptionsProps {
  onSelect: (value: string | string[] | { 
    website?: string; 
    brand_color?: string; 
    logo_file?: File | null; 
    continue?: boolean;
    logo_preview_url?: string;
  }) => void;
}
```

### Response Handling Logic
Updated `handleResponse` function in `ModernOnboardingFlow.tsx` to handle Continue button clicks:

```typescript
// Handle text input continue button
if (currentStep.type === 'text' && typeof value === 'object' && !Array.isArray(value) && 'continue' in value) {
  const valueToSave = websiteText;
  const newResponses = { ...responses, [stepId]: valueToSave };
  setResponses(newResponses);
  await saveStepData(stepId, valueToSave, newResponses);
  return;
}

// Handle branding input continue button
if (currentStep.type === 'branding' && typeof value === 'object' && !Array.isArray(value)) {
  if ('continue' in value) {
    const valueToSave = brandingData;
    const newResponses = { ...responses, [stepId]: valueToSave };
    setResponses(newResponses);
    await saveStepData(stepId, valueToSave, newResponses);
    return;
  }
}
```

### Preview URL Management
```typescript
// State includes preview URL
const [brandingData, setBrandingData] = useState<{
  brand_color?: string;
  logo_file?: File | null;
  logo_url?: string;
  logo_preview_url?: string; // For immediate preview
}>({
  brand_color: '#3b82f6',
  logo_file: null,
  logo_url: null,
  logo_preview_url: null
});

// Cleanup on unmount
useEffect(() => {
  return () => {
    clearAllTimeouts();
    // Cleanup preview URL to prevent memory leaks
    if (brandingData.logo_preview_url) {
      URL.revokeObjectURL(brandingData.logo_preview_url);
    }
  };
}, []);
``` 