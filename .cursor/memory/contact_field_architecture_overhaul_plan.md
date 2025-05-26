# Contact Field Architecture Overhaul: Implementation Plan

**Created:** 2025-01-27
**Last Updated:** 2025-01-27

## Overview

This document outlines the comprehensive plan for overhauling the contact field architecture to enable proper intake agent functionality. The current system has fundamental flaws that prevent in-chat contact collection, requiring a unified approach to contact data management.

## Current System Analysis

### Existing Architecture (Based on Memory & Codebase Analysis)

**Database Tables:**

- `form_fields`: Stores field definitions with `field_type` (in_conversation, post_conversation, pre-session)
- `agent_chat_users`: Stores user data with dedicated columns (`name`, `email`, `phone`) + `pre_session_fields` JSON
- `conversation_field_values`: Stores extracted field values from AI processing
- `conversation_discovered_values`: Stores additional discovered information
- `agents`: Contains `contact_info` JSON with `requireName`, `requireEmail`, `requirePhoneNumber` flags

**Current Data Flow:**

```
Pre-chat: PublicAgentAuthForm → agent_chat_users (name/email/phone columns + pre_session_fields JSON)
In-chat: AI extraction → conversation_field_values table
Post-chat: handle-chat-completion → email notifications with field data
```

**Critical Problems Identified:**

1. **Fragmented Contact Collection**: Multiple systems for contact data with no unified approach
2. **In-Chat Contact Gap**: AI-extracted contact fields go to `conversation_field_values`, never become actual contact data
3. **Data Flow Disconnection**: No mechanism to promote in-chat extracted contact fields to contact records
4. **Multiple Sources of Truth**: `agents.contact_info`, `form_fields`, `agent_chat_users` columns, `pre_session_fields` JSON

### Edge Functions Analysis (From Memory)

**extract-form-fields Function:**

- Recently refactored into modular structure (145 lines documented in memory)
- Processes conversations to extract form field values
- Saves to `conversation_field_values` table
- Uses OpenAI for field extraction with proper field ID mapping
- **Critical Issue**: No contact field routing logic

**chat-with-agent Function:**

- Refactored into modular structure (~100 lines main file)
- Reads user info from `agent_chat_users` for AI context
- **Needs Update**: Must read from new `contact_fields` JSON structure

**handle-chat-completion Function:**

- Sends email notifications with form field data
- Reads from `conversation_field_values` and `conversation_discovered_values`
- **Missing**: Contact creation logic when email exists

## Proposed Solution Architecture

### Single Source of Truth Design

**Core Principle**: Make `form_fields` table the unified system for all contact collection with explicit contact field typing.

**Key Innovations:**

1. **Field Data Types**: Add `field_data_type` enum to classify fields as contact vs conversation data
2. **Contact Field Routing**: AI extraction routes contact fields to contact storage, not conversation storage
3. **Unified Processing**: Same logic handles pre-chat, in-chat, and post-chat contact collection
4. **Contact Promotion**: Clear visitor → contact conversion when email provided

### Database Schema Changes

```sql
-- Form fields enhancement
ALTER TABLE form_fields ADD COLUMN field_data_type VARCHAR;
ALTER TABLE form_fields ADD COLUMN contact_field_mapping VARCHAR;

-- Contact field types: 'user_email', 'user_phone', 'user_name', 'user_address', 'custom'
-- Unique constraint: one contact field type per agent
CREATE UNIQUE INDEX idx_agent_contact_field_type
ON form_fields (agent_id, field_data_type)
WHERE field_data_type IN ('user_email', 'user_phone', 'user_name', 'user_address');

-- Agent chat users simplification
ALTER TABLE agent_chat_users ADD COLUMN contact_fields JSONB;
-- Remove dedicated columns after migration
ALTER TABLE agent_chat_users DROP COLUMN email, phone, name, pre_session_fields;

-- Contact table (PR 2)
CREATE TABLE contacts (
  id UUID PRIMARY KEY,
  email VARCHAR UNIQUE NOT NULL,
  name VARCHAR,
  phone VARCHAR,
  address TEXT,
  additional_fields JSONB,
  organization_id UUID REFERENCES organizations(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE agent_chat_users ADD COLUMN contact_id UUID REFERENCES contacts(id);
```

### New Unified Data Flow

```
Form Field (field_data_type) → AI Extraction → Contact Field Routing → Contact Creation

Pre-chat: Form submission → contact_fields JSON
In-chat: AI extraction → contact_fields JSON
Post-chat: AI extraction → conversation_field_values (non-contact data)
Chat completion: contact_fields.email exists → create/update contact
```

## Implementation Plan

### PR 1: Complete Field Data Type System Implementation

**Goal**: Implement unified field data type system with full backward compatibility across all edge functions

#### Commit 1: Database Schema Foundation

- Add `field_data_type` and `contact_field_mapping` columns to form_fields
- Add unique constraint for contact field types per agent
- Add `contact_fields` JSONB column to agent_chat_users
- Backfill existing fields with `field_data_type = 'custom'`
- Update TypeScript database types

#### Commit 2: Form Field UI Enhancement

- Update `AgentFormFieldsTab.tsx` with field data type dropdown
- Add contact field mapping input for custom contact fields
- Validation to prevent duplicate contact field types per agent
- Update form field display to show data type
- Migration tool UI for converting existing agents

#### Commit 3: Pre-Chat Processing Updates

- Update `PublicAgentAuthForm.tsx` to route contact data to contact_fields JSON
- Update `get-public-agent` edge function to return field_data_type
- Support both old contact_info system and new field data types during transition

#### Commit 4: **Critical AI Extraction Update**

**Files**: `extract-form-fields/lib/field-processor.ts`, `extract-form-fields/lib/database.ts`

- **Key Logic Change**: Check `field_data_type` in extracted fields
- Route contact field types to `agent_chat_users.contact_fields` JSON
- Route non-contact fields to `conversation_field_values` table as before
- Add contact field update functions
- Maintain backward compatibility

#### Commit 5: Chat Context and Inbox Updates

- Update `chat-with-agent/lib/user-formatter.ts` to read from contact_fields JSON
- Update `get-inbox-conversations` to read user info from contact_fields JSON
- Support both old column-based and new JSON-based data during transition

#### Commit 6: Legacy System Cleanup

- Remove contact_info toggles from agent configuration UI
- Remove all code references to `requireName`/`requireEmail`/`requirePhoneNumber`
- Remove `contact_info` column from agents table
- Remove dedicated `name`/`email`/`phone` columns from agent_chat_users
- Complete migration verification

### PR 2: Contact Table and Contact Management System

**Goal**: Implement contacts table and visitor-to-contact promotion with full contact management

#### Commit 1: Contact Table Creation

- Create contacts table with proper indexes and constraints
- Add contact_id foreign key to agent_chat_users table
- Unique email constraint per organization

#### Commit 2: Contact Creation and Deduplication Logic

- Implement `contactService.ts` with email-based contact lookup and creation
- Add contact deduplication logic (merge additional_fields, update standard fields)
- Add contact promotion service (convert agent_chat_user to contact)
- Contact field normalization utilities

#### Commit 3: **Edge Function Contact Processing**

**File**: `handle-chat-completion/index.ts`

- **Critical Logic**: Check `agent_chat_users.contact_fields` for email on chat completion
- If email exists: find/create contact, merge all contact_fields data into contact record
- Link agent_chat_user to contact via contact_id
- Update email notifications to include contact information
- Update webhook payloads with contact data

#### Commit 4: Contact Management UI

- Create contacts list page with search and filtering
- Add contact detail view with conversation history
- Add contact editing capabilities for additional fields
- Contact export functionality

#### Commit 5: Conversation-Contact Integration

- Update conversation queries to include contact information
- Add contact context to chat interfaces
- Update analytics and reporting to show contact-based metrics
- Anonymous vs identified conversation tracking

## Edge Function Changes Summary

### Critical Updates Required

1. **`extract-form-fields`**:

   - **Major Change**: Route contact fields to agent_chat_users.contact_fields instead of conversation_field_values
   - Add field data type checking logic in field-processor.ts
   - Add contact field update functions in database.ts

2. **`handle-chat-completion`**:

   - **Major Addition**: Add contact creation logic when email exists in contact_fields
   - Update email notifications to include contact information
   - Update webhook payloads with contact data

3. **`get-inbox-conversations`**:

   - **Update**: Read contact info from new JSON structure instead of dedicated columns

4. **`chat-with-agent`**:

   - **Update**: Build AI context from contact_fields JSON instead of dedicated columns

5. **`get-public-agent`**:
   - **Minor Update**: Return field_data_type for form generation

## Memory Integration Notes

### Existing Memory Files Referenced

- `extract-form-fields_maintenance.md`: Modular structure already in place, need to update field-processor.ts
- `chat-with-agent_maintenance.md`: User formatter needs contact_fields JSON support
- `chat_conversation_optimization.md`: Conversation creation patterns remain unchanged
- `database_message_structure.md`: Message structure patterns remain unchanged

### New Memory Files to Create

- `contact_field_architecture_implementation.md`: Track implementation progress
- `contact_management_system.md`: Document contact table and management features
- `field_data_type_migration.md`: Document migration process and rollback procedures

## Success Criteria

1. **In-chat contact collection works**: AI-extracted contact fields create proper contacts
2. **Unified form field management**: Single UI for all field types
3. **Clean contact data**: Proper deduplication and data quality
4. **Backward compatibility**: No data loss during migration
5. **Performance maintained**: No degradation in chat or extraction performance

## Risk Mitigation

### Backward Compatibility Strategy

- Support both old and new data structures during PR 1
- Gradual migration with rollback capabilities
- Feature flags for gradual rollout
- Comprehensive testing at each commit

### Performance Considerations

- JSON field indexing for contact_fields lookups
- Efficient contact deduplication queries
- Batch processing for large migrations
- Edge function cold start optimization

### Data Migration Strategy

- Safe column removal with backup procedures
- Contact field data preservation during schema changes
- Validation scripts for data integrity
- Rollback procedures for each major change

This architecture change enables the core intake agent use case while creating a foundation for advanced contact management features.
