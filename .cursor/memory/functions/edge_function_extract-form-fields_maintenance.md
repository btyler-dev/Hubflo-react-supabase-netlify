# Extract Form Fields Edge Function Refactoring

**Created:** 2025-05-23
**Last Updated:** 2025-01-25

## Overview

The extract-form-fields Edge Function is responsible for processing conversations to extract form field values, discover additional relevant information, and generate conversation summaries. This document details the refactoring of this function from a monolithic approach to a modular structure.

## Latest Update: Database Save Logic Fix (2025-01-25)

### Problem Fixed
After fixing the OpenAI schema validation issue, form fields were being extracted successfully but not saved to the `conversation_field_values` table. The extracted values only existed in the API response but were never persisted to the database, causing them to not appear in the inbox/contacts sidebars.

### Root Cause
The main `index.ts` file was missing the logic to save extracted form field values to the database. While the `saveFieldValue()` function existed in `database.ts`, it was never called from the main extraction flow.

### Solution Implemented
**Added Database Save Logic**: After successful form field extraction, the function now:

1. **Imports saveFieldValue**: Added import for the existing `saveFieldValue` function
2. **Iterates through extracted fields**: Loops through each extracted field value
3. **Saves to database**: Calls `saveFieldValue()` for each non-empty field value  
4. **Logs save operations**: Provides detailed logging for debugging
5. **Tracks success count**: Reports how many fields were successfully saved

### Code Changes
```typescript
// Added import
import { saveFieldValue } from "./lib/database.ts";

// Added Step 5: Save extracted form field values to database
let savedFieldsCount = 0;
if (formResult.success && Object.keys(formResult.extractedFields).length > 0) {
  for (const [fieldId, value] of Object.entries(formResult.extractedFields)) {
    if (value !== null && value !== undefined && value !== "") {
      const savedValue = await saveFieldValue(conversationId, fieldId, String(value));
      if (savedValue) savedFieldsCount++;
    }
  }
}
```

### Files Modified (Database Save Fix)
- `index.ts`: Added `saveFieldValue` import and Step 5 database save logic

### Deployment Details (Database Save Fix)  
- **Deployed**: 2025-01-25 via `supabase functions deploy extract-form-fields`
- **Script Size**: 100.1kB
- **Status**: ✅ Live on production

### Expected Impact (Database Save Fix)
- **Before**: Extracted form fields only existed in API response, not saved to database
- **After**: Extracted fields are saved to `conversation_field_values` table and appear in UI sidebars
- **Database Table**: `conversation_field_values` will now contain extracted field values
- **UI Display**: Form fields will appear in inbox and contacts sidebars under "Extracted Information"

## Previous Update: OpenAI Schema Validation Fix (2025-01-25)

### Problem Fixed
The form field extraction was failing with "Invalid schema for response_format 'form_field_extraction'" error. The OpenAI API was rejecting the JSON schema because it violated Structured Outputs requirements.

### Root Cause
The schema used a complex type union for the `value` property:
```typescript
// FAILING SCHEMA:
value: {
  type: ["string", "number", "boolean", "array", "null"],  // ❌ INVALID
  description: "Extracted field value - null if not found or unclear"
}
```

Problems:
1. **Array without items**: Using `type: "array"` without specifying `items` property
2. **Complex type union**: 5 different types in one union is too complex for OpenAI
3. **Schema validation failure**: OpenAI validates schemas before processing

### Solution Implemented
**Simplified Schema Type**: Changed to simple string/null union that matches the working conversation analysis pattern:

```typescript
// WORKING SCHEMA:
value: {
  type: ["string", "null"],
  description: "Extracted field value as string, null if not found or unclear"
}
```

### Files Modified (Schema Fix)
- `lib/form-extraction.ts`: Updated `generateFormFieldsSchema()` function to use simple `["string", "null"]` type union

### Deployment Details (Schema Fix)
- **Deployed**: 2025-01-25 via `supabase functions deploy extract-form-fields`
- **Script Size**: 98.58kB  
- **Status**: ✅ Live on production

### Expected Impact (Schema Fix)
- **Before**: Form field extraction failed with "Invalid schema" OpenAI API error
- **After**: Schema now passes OpenAI validation and processes requests successfully
- **Unchanged**: All other functionality, response format, and processing logic

### Previous Update: Form Field Extraction Fix (2025-01-23)

### Problem Fixed  
The form field extraction was failing because the AI couldn't map human-readable field names like "Company Name" to database UUIDs like `abc-123-def-456`. The conversation analysis (sentiment, priority, etc.) worked fine because it used semantic field names.

### Solution Implemented
**New Array-Based Response Format**: Instead of forcing AI to use UUIDs as JSON keys, we now:

1. **Enhanced Prompts**: Include both field name AND field ID in prompts
   - OLD: `"Company Name": Expected type: text`
   - NEW: `- "Company Name" (ID: abc-123-def): The name of the company (Type: text)`

2. **New Response Schema**: AI returns structured array instead of UUID-keyed object
   ```typescript
   // NEW FORMAT AI RETURNS:
   {
     "extracted_fields": [
       {
         "field_id": "abc-123-def",
         "field_name": "Company Name", 
         "value": "Microsoft Corporation"
       }
     ]
   }
   
   // CONVERTED BACK TO:
   {
     "abc-123-def": "Microsoft Corporation"
   }
   ```

3. **Backward Compatibility**: Response processing converts new format back to expected `field_id: value` format

### Files Modified
- `lib/form-extraction.ts`: Updated schema generation, prompt building, and response processing
- No changes to conversation analysis or discovered values (they still work)

### Files Modified (Schema Fix)
- `lib/form-extraction.ts`: Updated `generateFormFieldsSchema()` function to use simple `["string", "null"]` type union

### Deployment Details (Schema Fix)
- **Deployed**: 2025-01-25 via `supabase functions deploy extract-form-fields`
- **Script Size**: 98.58kB
- **Status**: ✅ Live on production

### Expected Impact (Schema Fix)
- **Before**: Form field extraction failed with "Invalid schema" OpenAI API error
- **After**: Schema now passes OpenAI validation and processes requests successfully
- **Unchanged**: All other functionality, response format, and processing logic

### Previous Deployment Details
- **Deployed**: 2025-01-23 via `supabase functions deploy extract-form-fields`
- **Script Size**: 98.69kB
- **Status**: ✅ Live on production

### Previous Expected Impact
- **Before**: Form field extraction consistently failed due to UUID mapping issues
- **After**: AI can now understand field context and extract values successfully
- **Unchanged**: Conversation analysis, discovered values, and all other functionality

## Problem Description

The original implementation had several issues:

1. **Monolithic Structure**: All code was in a single file (759 lines) with mixed concerns, making maintenance difficult
2. **Excessive Logging**: Console logs were scattered throughout the code with inconsistent formatting
3. **No Type Safety**: Lack of proper TypeScript interfaces for data structures
4. **Duplicate Code**: Multiple blocks of similar code for API calls and error handling
5. **Poor Error Handling**: Inconsistent error handling approaches across different operations
6. **Hard-to-Test**: Tightly coupled components made unit testing nearly impossible
7. **No Separation of Concerns**: HTTP handling, database operations, and API calls were mixed together

## Solution: Modular Refactoring

The function was refactored into a modular structure with clear separation of concerns:

### Directory Structure

```
extract-form-fields/
├── deno.json         - Module imports configuration
├── index.ts          - Main entry point (reduced to ~100 lines)
├── lib/
    ├── types.ts      - TypeScript interfaces
    ├── logger.ts     - Centralized logging
    ├── utils.ts      - Common utilities
    ├── database.ts   - Database operations
    ├── openai-service.ts - OpenAI API interactions
    └── field-processor.ts - Field extraction processing
```

### Module Responsibilities

1. **types.ts**: Defines all TypeScript interfaces for the function
2. **logger.ts**: Provides a standardized logging system with tags and log levels
3. **utils.ts**: Contains shared utilities like CORS headers, error responses, and credential validation
4. **database.ts**: Handles all database interactions (fetching, saving, verification)
5. **openai-service.ts**: Manages OpenAI API calls and prompt construction
6. **field-processor.ts**: Processes extracted field values and discovered values
7. **index.ts**: Main entry point that orchestrates the process flow

## Key Decision Points

1. **Centralized Logging**: Implemented a consistent logging system with tags to better organize log output and enable selective debugging
2. **TypeScript Interfaces**: Added proper typing for all data structures to improve code reliability and developer experience
3. **Modular Approach**: Split functionality into logical modules based on responsibility
4. **Error Handling Strategy**: Standardized error handling across all modules with proper context
5. **Configuration Approach**: Added deno.json for module imports to simplify import paths
6. **Prompt Separation**: Moved AI prompts to their own builder functions for better maintainability
7. **Verification Logic**: Kept verification checks for critical operations like saving summaries

## Code Patterns

### Modular Import Pattern

```typescript
// Import types and utilities
import { RequestBody, ExtractResponse } from "@/types.ts";

import {
  corsHeaders,
  formatConversation,
  createErrorResponse,
} from "@/utils.ts";
```

### Centralized Logging

```typescript
// Instead of console.log scattered throughout
logger.info(`Fetched ${messages.length} messages`, "DB");
logger.error("No messages found in the conversation", "DB");
logger.debug("Raw summary from OpenAI:", "SUMMARY", conversationSummary);
```

### Service-Based API Calls

```typescript
// Extracting fields using a service
extractedFields = await extractFormFields(formattedConversation, formFields);

// Generating summary using a service
const conversationSummary = await generateConversationSummary(
  formattedConversation
);
```

### Structured Error Handling

```typescript
try {
  // Operation code
} catch (error) {
  logger.error("Error message", "TAG", error);
  return createErrorResponse(error);
}
```

## Considerations for Future Development

1. **Testing**: The modular structure now allows for better unit testing of individual components
2. **Feature Extensions**: Additional field types or extraction methods can be added more easily
3. **Performance Monitoring**: Could add timing metrics to track performance of different operations
4. **Rate Limiting**: Consider adding rate limiting for OpenAI API calls
5. **Caching**: Could implement caching for frequently accessed data
6. **Security Enhancements**: Further validate and sanitize inputs
7. **Batch Processing**: Consider supporting batch operations for multiple conversations
8. **OpenAI Model Upgrade**: The current implementation uses gpt-4.1-mini-2025-04-14, but should be updated as newer models become available

## Impact of Changes

1. **Maintainability**: Significantly improved through modular structure and clear separation of concerns
2. **Readability**: Enhanced with consistent patterns and better organization
3. **Extensibility**: New features can be added with minimal changes to existing code
4. **Reliability**: Better error handling and type safety
5. **Development Experience**: More intuitive code structure, easier to understand and modify
