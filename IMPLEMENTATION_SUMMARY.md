# Agent-Level Link Management Implementation

## Overview
This implementation moves links from organization-level `knowledge_items` to agent-specific settings in the `allow_web_search` column of the `agents` table. The new structure provides richer metadata for each link, including custom AI instructions.

## Changes Made

### 1. Database Changes
- **Migration Script**: Converted the `allow_web_search` column from a string to a JSONB structure.
- **Legacy Format**: `"enabled"` or `"disabled"` string values.
- **New Format**: 
  ```json
  {
    "google_search": boolean,
    "company_website": boolean,
    "links": [
      {
        "id": "string (uuid)",
        "title": "string",
        "url": "string",
        "description": "string | null",
        "ai_instructions": "string | null",
        "created_at": "string (timestamp)"
      }
    ]
  }
  ```

### 2. TypeScript Interface Updates
- Created `AgentLink` and `WebSearchSettings` interfaces in src/types/webSearchSettings.ts
- Updated `Agent` interface to support both legacy and new formats of `allow_web_search`

### 3. UI Components Created/Modified
- **New Component**: `LinkEditorModal` - A modal dialog for adding/editing links
- **Updated Component**: `WebSearchModal` - Now manages links directly without using `knowledge_items`
  - Added ability to add, edit, and delete links
  - Added support for adding AI-specific instructions for each link

### 4. Edge Function Updates
- Updated `chat-with-agent` function to handle the new links structure
- Improved how link information is provided to AI by including title, description, and AI instructions
- Added backward compatibility for legacy formats
- Added checking for both string format and new JSON object format

### 5. User Experience Improvements
- Users can now manage links directly in the agent configuration
- Added ability to provide specific AI instructions for each link
- Improved organization of links with detailed metadata

## Migration Strategy
- The database migration maintains backward compatibility by preserving existing settings
- The edge function can handle both old and new formats
- UI components are updated to work with the new format only

## Future Considerations
- Eventually, we may want to remove the legacy format support
- May consider deprioritizing or removing the `knowledge_items` links entirely
- Could add bulk import/export of links for easier management 