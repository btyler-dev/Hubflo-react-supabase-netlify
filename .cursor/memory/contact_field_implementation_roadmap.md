# Contact Field Architecture Implementation Roadmap

**Created:** 2025-01-27
**Last Updated:** 2025-01-27

## Overview

This document provides a detailed, step-by-step implementation roadmap for the Contact Field Architecture Overhaul. Each task includes specific file changes, code examples, and validation steps.

## Phase 1: Database Schema Foundation

### Task 1.1: Create Migration for Field Data Types

**File**: `supabase/migrations/20250127_add_field_data_types.sql`

```sql
-- Add field_data_type column to form_fields
ALTER TABLE form_fields ADD COLUMN field_data_type VARCHAR;
ALTER TABLE form_fields ADD COLUMN contact_field_mapping VARCHAR;

-- Create enum constraint for field_data_type
ALTER TABLE form_fields ADD CONSTRAINT form_fields_field_data_type_check
CHECK (field_data_type IN ('user_email', 'user_phone', 'user_name', 'user_address', 'custom', 'conversation'));

-- Backfill existing fields with 'conversation' as default
UPDATE form_fields
SET field_data_type = 'conversation'
WHERE field_data_type IS NULL;

-- Make field_data_type NOT NULL
ALTER TABLE form_fields ALTER COLUMN field_data_type SET NOT NULL;
ALTER TABLE form_fields ALTER COLUMN field_data_type SET DEFAULT 'conversation';

-- Create unique constraint for contact field types per agent
CREATE UNIQUE INDEX idx_agent_contact_field_type
ON form_fields (agent_id, field_data_type)
WHERE field_data_type IN ('user_email', 'user_phone', 'user_name', 'user_address');

-- Add contact_fields JSONB column to agent_chat_users
ALTER TABLE agent_chat_users ADD COLUMN contact_fields JSONB DEFAULT '{}'::jsonb;

-- Add index for contact_fields JSON queries
CREATE INDEX idx_agent_chat_users_contact_fields_gin ON agent_chat_users USING gin (contact_fields);

-- Add comments for documentation
COMMENT ON COLUMN form_fields.field_data_type IS 'Type of data this field collects: user_email, user_phone, user_name, user_address, custom (contact), conversation';
COMMENT ON COLUMN form_fields.contact_field_mapping IS 'For custom contact fields, the key name to use in contact data';
COMMENT ON COLUMN agent_chat_users.contact_fields IS 'JSON object storing contact field values extracted from conversations or pre-chat forms';
```

**Validation**:

```sql
-- Verify migration
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'form_fields' AND column_name IN ('field_data_type', 'contact_field_mapping');

SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'agent_chat_users' AND column_name = 'contact_fields';
```

### Task 1.2: Update TypeScript Database Types

**File**: `src/types/database.types.ts`

Update the form_fields interface:

```typescript
form_fields: {
  Row: {
    agent_id: string | null
    created_at: string | null
    field_type: string
    field_data_type: string  // NEW
    contact_field_mapping: string | null  // NEW
    id: string
    instructions: string | null
    is_required: boolean | null
    position: number | null
    title: string
    updated_at: string | null
  }
  Insert: {
    agent_id?: string | null
    created_at?: string | null
    field_type?: string
    field_data_type?: string  // NEW
    contact_field_mapping?: string | null  // NEW
    id?: string
    instructions?: string | null
    is_required?: boolean | null
    position?: number | null
    title: string
    updated_at?: string | null
  }
  Update: {
    agent_id?: string | null
    created_at?: string | null
    field_type?: string
    field_data_type?: string  // NEW
    contact_field_mapping?: string | null  // NEW
    id?: string
    instructions?: string | null
    is_required?: boolean | null
    position?: number | null
    title?: string
    updated_at?: string | null
  }
  // ... relationships remain the same
}
```

Update agent_chat_users interface:

```typescript
agent_chat_users: {
  Row: {
    created_at: string | null;
    email: string | null;
    id: string;
    is_anonymous: boolean | null;
    metadata: Json | null;
    name: string | null;
    phone: string | null;
    updated_at: string | null;
    pre_session_fields: Json | null;
    contact_fields: Json | null; // NEW
  }
  // ... Insert and Update types with contact_fields
}
```

**Validation**: Run `npm run type-check` to ensure no TypeScript errors.

## Phase 2: Form Field UI Enhancement

### Task 2.1: Update Form Field Dialog

**File**: `src/components/agent/form/FormFieldDialog.tsx`

Add field data type selection:

```typescript
// Add to form schema
const formFieldSchema = z.object({
  title: z.string().min(1, "Title is required"),
  field_key: z.string().min(1, "Field key is required")
    .regex(/^[a-z0-9_]+$/, "Field key must contain only lowercase letters, numbers, and underscores"),
  is_required: z.boolean().default(false),
  field_data_type: z.enum(['user_email', 'user_phone', 'user_name', 'user_address', 'custom', 'conversation']).default('conversation'),
  contact_field_mapping: z.string().optional(),
});

// Add field data type dropdown in the form
<FormField
  control={form.control}
  name="field_data_type"
  render={({ field }) => (
    <FormItem>
      <FormLabel>Field Data Type</FormLabel>
      <Select onValueChange={field.onChange} defaultValue={field.value}>
        <FormControl>
          <SelectTrigger>
            <SelectValue placeholder="Select field data type" />
          </SelectTrigger>
        </FormControl>
        <SelectContent>
          <SelectItem value="conversation">Conversation Data</SelectItem>
          <SelectItem value="user_email">Contact Email</SelectItem>
          <SelectItem value="user_phone">Contact Phone</SelectItem>
          <SelectItem value="user_name">Contact Name</SelectItem>
          <SelectItem value="user_address">Contact Address</SelectItem>
          <SelectItem value="custom">Custom Contact Field</SelectItem>
        </SelectContent>
      </Select>
      <FormMessage />
    </FormItem>
  )}
/>

// Conditional contact field mapping input
{watchFieldDataType === 'custom' && (
  <FormField
    control={form.control}
    name="contact_field_mapping"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Contact Field Key</FormLabel>
        <FormControl>
          <Input
            placeholder="e.g., company, industry, budget"
            {...field}
          />
        </FormControl>
        <FormDescription>
          The key name to use when storing this field in contact data
        </FormDescription>
        <FormMessage />
      </FormItem>
    )}
  />
)}
```

### Task 2.2: Update Agent Form Fields Tab

**File**: `src/components/agent/tabs/AgentFormFieldsTab.tsx`

Add field data type display and validation:

```typescript
// Add to FormField interface
interface FormField extends DbFormField {
  fieldType?: string;
  options?: string[];
  field_type: string;
  field_data_type: string;  // NEW
  contact_field_mapping?: string;  // NEW
  description?: string;
}

// Add validation for duplicate contact field types
const validateContactFieldType = (fieldDataType: string, currentFieldId?: string) => {
  if (['user_email', 'user_phone', 'user_name', 'user_address'].includes(fieldDataType)) {
    const existingField = formFields.find(f =>
      f.field_data_type === fieldDataType &&
      f.id !== currentFieldId
    );
    if (existingField) {
      throw new Error(`A ${fieldDataType.replace('user_', '')} field already exists for this agent`);
    }
  }
};

// Update form field display to show data type
const getFieldDataTypeLabel = (fieldDataType: string) => {
  const labels = {
    'user_email': 'Contact Email',
    'user_phone': 'Contact Phone',
    'user_name': 'Contact Name',
    'user_address': 'Contact Address',
    'custom': 'Custom Contact',
    'conversation': 'Conversation Data'
  };
  return labels[fieldDataType] || fieldDataType;
};

// Add data type badge to field display
<div className="flex items-center gap-2">
  <span className="font-medium">{field.title}</span>
  <Badge variant={field.field_data_type?.startsWith('user_') || field.field_data_type === 'custom' ? 'default' : 'secondary'}>
    {getFieldDataTypeLabel(field.field_data_type)}
  </Badge>
</div>
```

## Phase 3: Pre-Chat Processing Updates

### Task 3.1: Update Public Agent Auth Form

**File**: `src/components/agent/public/PublicAgentAuthForm.tsx`

Update form submission to use contact_fields:

```typescript
// Update form submission handler
const handleSubmit = async (data: FormData) => {
  setIsSubmitting(true);

  try {
    // Separate contact fields from other data
    const contactFields: Record<string, any> = {};
    const otherFields: Record<string, any> = {};

    // Process standard contact fields
    if (data.name) contactFields.name = data.name;
    if (data.email) contactFields.email = data.email;
    if (data.phone) contactFields.phone = data.phone;

    // Process pre-session fields based on their field_data_type
    preSessionFields.forEach((field) => {
      const fieldKey = `pre_session_${field.id}`;
      const value = data[fieldKey];

      if (value) {
        if (
          field.field_data_type?.startsWith("user_") ||
          field.field_data_type === "custom"
        ) {
          // This is a contact field
          const contactKey =
            field.contact_field_mapping ||
            field.field_data_type?.replace("user_", "") ||
            field.title.toLowerCase();
          contactFields[contactKey] = value;
        } else {
          // This is other pre-session data
          otherFields[field.title] = value;
        }
      }
    });

    // Prepare submission data
    const submissionData = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      contact_fields: contactFields,
      pre_session_fields: otherFields, // Non-contact pre-session data
    };

    const success = await onSubmit(submissionData);
    if (success) {
      // Handle success
    }
  } catch (error) {
    console.error("Form submission error:", error);
  } finally {
    setIsSubmitting(false);
  }
};
```

### Task 3.2: Update Get Public Agent Edge Function

**File**: `supabase/functions/get-public-agent/index.ts`

Update to return field_data_type information:

```typescript
// Update form fields query to include field_data_type
const { data: formFields, error: formFieldsError } = await supabase
  .from("form_fields")
  .select(
    "id, title, field_type, field_data_type, contact_field_mapping, is_required, position"
  )
  .eq("agent_id", agent.id)
  .eq("field_type", "pre-session")
  .order("position", { ascending: true });

// Include field_data_type in response
return new Response(
  JSON.stringify({
    agent: {
      ...agent,
      form_fields: formFields || [],
    },
    organization,
  }),
  {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  }
);
```

## Phase 4: Critical AI Extraction Update

### Task 4.1: Update Extract Form Fields - Field Processor

**File**: `supabase/functions/extract-form-fields/lib/field-processor.ts`

Add contact field routing logic:

```typescript
/**
 * Process and save extracted field values with contact field routing
 */
export async function processExtractedFields(
  conversationId: string,
  formFields: FormField[],
  extractedFields: Record<string, unknown>
): Promise<{
  conversationFields: FieldValue[];
  contactFields: Record<string, any>;
}> {
  logger.info(
    "Processing extracted field values with contact routing",
    "FIELD"
  );

  const conversationFields: FieldValue[] = [];
  const contactFields: Record<string, any> = {};

  // Process each form field
  for (const field of formFields) {
    const extractedValue = extractedFields[field.id] as string;

    if (!extractedValue || extractedValue === "Not provided") {
      continue;
    }

    // Check if this is a contact field
    if (isContactField(field.field_data_type)) {
      logger.info(
        `Routing field "${field.title}" to contact fields`,
        "CONTACT"
      );

      const contactKey = getContactFieldKey(field);
      contactFields[contactKey] = extractedValue;
    } else {
      // This is a conversation field - save to conversation_field_values
      logger.info(
        `Saving field "${field.title}" to conversation fields`,
        "FIELD"
      );

      const savedValue = await saveFieldValue(
        conversationId,
        field.id,
        extractedValue
      );
      if (savedValue) {
        conversationFields.push(savedValue);
      }
    }
  }

  // Update agent_chat_user with contact fields if any were found
  if (Object.keys(contactFields).length > 0) {
    await updateAgentChatUserContactFields(conversationId, contactFields);
  }

  return { conversationFields, contactFields };
}

/**
 * Check if a field data type represents contact data
 */
function isContactField(fieldDataType: string): boolean {
  return [
    "user_email",
    "user_phone",
    "user_name",
    "user_address",
    "custom",
  ].includes(fieldDataType);
}

/**
 * Get the contact field key for storing in contact_fields JSON
 */
function getContactFieldKey(field: FormField): string {
  if (field.field_data_type === "custom" && field.contact_field_mapping) {
    return field.contact_field_mapping;
  }

  const keyMap = {
    user_email: "email",
    user_phone: "phone",
    user_name: "name",
    user_address: "address",
  };

  return (
    keyMap[field.field_data_type] ||
    field.title.toLowerCase().replace(/\s+/g, "_")
  );
}
```

### Task 4.2: Update Extract Form Fields - Database Functions

**File**: `supabase/functions/extract-form-fields/lib/database.ts`

Add contact field update function:

```typescript
/**
 * Update agent_chat_user contact_fields with extracted contact data
 */
export async function updateAgentChatUserContactFields(
  conversationId: string,
  contactFields: Record<string, any>
): Promise<boolean> {
  logger.info(
    `Updating contact fields for conversation: ${conversationId}`,
    "CONTACT"
  );

  try {
    // First, get the agent_chat_user_id from the conversation
    const conversationResponse = await fetch(
      `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}&select=agent_chat_user_id`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!conversationResponse.ok) {
      logger.error(
        "Failed to fetch conversation for contact update",
        "CONTACT"
      );
      return false;
    }

    const conversationData = await conversationResponse.json();
    if (!conversationData || conversationData.length === 0) {
      logger.error("Conversation not found for contact update", "CONTACT");
      return false;
    }

    const agentChatUserId = conversationData[0].agent_chat_user_id;
    if (!agentChatUserId) {
      logger.error("No agent_chat_user_id found for conversation", "CONTACT");
      return false;
    }

    // Get current contact_fields to merge with new data
    const currentUserResponse = await fetch(
      `${supabaseUrl}/rest/v1/agent_chat_users?id=eq.${agentChatUserId}&select=contact_fields`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    let currentContactFields = {};
    if (currentUserResponse.ok) {
      const userData = await currentUserResponse.json();
      if (userData && userData.length > 0) {
        currentContactFields = userData[0].contact_fields || {};
      }
    }

    // Merge current and new contact fields
    const mergedContactFields = { ...currentContactFields, ...contactFields };

    // Update the agent_chat_user with merged contact fields
    const updateResponse = await fetch(
      `${supabaseUrl}/rest/v1/agent_chat_users?id=eq.${agentChatUserId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contact_fields: mergedContactFields,
          updated_at: getCurrentTimestamp(),
        }),
      }
    );

    if (!updateResponse.ok) {
      const errorText = await updateResponse.text();
      logger.error(`Failed to update contact fields: ${errorText}`, "CONTACT");
      return false;
    }

    logger.info(
      "Successfully updated contact fields",
      "CONTACT",
      mergedContactFields
    );
    return true;
  } catch (error) {
    logger.error("Exception updating contact fields:", "CONTACT", error);
    return false;
  }
}
```

### Task 4.3: Update Extract Form Fields - Types

**File**: `supabase/functions/extract-form-fields/lib/types.ts`

Add field_data_type to FormField interface:

```typescript
// Form field type from database
export interface FormField {
  id: string;
  agent_id: string;
  title: string;
  description?: string;
  field_type: string;
  field_data_type: string; // NEW
  contact_field_mapping?: string; // NEW
  field_key?: string;
  is_required: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}
```

## Phase 5: Chat Context and Inbox Updates

### Task 5.1: Update Chat User Formatter

**File**: `supabase/functions/chat-with-agent/lib/user-formatter.ts`

Update to read from contact_fields JSON:

```typescript
export function formatUserInformation(user: AgentChatUser): string {
  if (!user) return "";

  let result = "User information:";
  let hasAnyField = false;

  // First, try to get contact information from contact_fields JSON
  if (user.contact_fields && typeof user.contact_fields === "object") {
    const contactFields = user.contact_fields as Record<string, any>;

    // Add standard contact fields
    if (contactFields.name && contactFields.name.trim()) {
      result += ` name=${contactFields.name.trim()}`;
      hasAnyField = true;
    }

    if (contactFields.email && contactFields.email.trim()) {
      result += ` email=${contactFields.email.trim()}`;
      hasAnyField = true;
    }

    if (contactFields.phone && contactFields.phone.trim()) {
      result += ` phone=${contactFields.phone.trim()}`;
      hasAnyField = true;
    }

    // Add other contact fields
    Object.entries(contactFields).forEach(([key, value]) => {
      if (
        !["name", "email", "phone"].includes(key) &&
        value &&
        String(value).trim()
      ) {
        result += ` ${key}=${String(value).trim()}`;
        hasAnyField = true;
      }
    });
  }

  // Fallback to legacy fields if contact_fields is empty
  if (!hasAnyField) {
    // Legacy field reading logic (existing code)
    const userName = user.name || user.full_name;
    if (userName && userName.trim()) {
      result += ` name=${userName.trim()}`;
      hasAnyField = true;
    }

    if (user.email && user.email.trim()) {
      result += ` email=${user.email.trim()}`;
      hasAnyField = true;
    }

    const userPhone = user.phone || user.full_phone;
    if (userPhone && String(userPhone).trim()) {
      result += ` phone=${String(userPhone).trim()}`;
      hasAnyField = true;
    }

    // Continue with existing pre_session_fields logic...
  }

  return hasAnyField ? result : "";
}
```

### Task 5.2: Update Chat Agent Types

**File**: `supabase/functions/chat-with-agent/lib/types.ts`

Add contact_fields to AgentChatUser interface:

```typescript
export interface AgentChatUser {
  id?: string;
  name?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  full_phone?: string;
  industry?: string;
  contact_fields?: Record<string, any>; // NEW
  pre_session_fields?: Record<string, string> | string;
  agentChatUserData?: Record<string, string>;
  [key: string]: unknown;
}
```

## Phase 6: Handle Chat Completion Updates

### Task 6.1: Add Contact Creation Logic

**File**: `supabase/functions/handle-chat-completion/index.ts`

Add contact creation when email exists in contact_fields:

```typescript
// After fetching conversation details, check for contact creation
if (conversation.agent_chat_user_id) {
  // Fetch agent_chat_user to check for contact fields
  const { data: agentChatUser, error: userError } = await supabase
    .from("agent_chat_users")
    .select("contact_fields, contact_id")
    .eq("id", conversation.agent_chat_user_id)
    .maybeSingle();

  if (!userError && agentChatUser && agentChatUser.contact_fields) {
    const contactFields = agentChatUser.contact_fields as Record<string, any>;

    // Check if we have an email to create/update a contact
    if (contactFields.email && !agentChatUser.contact_id) {
      try {
        await createOrUpdateContact(
          contactFields.email,
          contactFields,
          conversation.agent.organization_id,
          conversation.agent_chat_user_id
        );
      } catch (contactError) {
        console.error("Error creating contact:", contactError);
        // Continue with normal flow even if contact creation fails
      }
    }
  }
}

/**
 * Create or update a contact from agent_chat_user contact_fields
 */
async function createOrUpdateContact(
  email: string,
  contactFields: Record<string, any>,
  organizationId: string,
  agentChatUserId: string
): Promise<void> {
  // Check if contact already exists
  const { data: existingContact, error: findError } = await supabase
    .from("contacts")
    .select("id, additional_fields")
    .eq("email", email)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (findError && findError.code !== "PGRST116") {
    throw findError;
  }

  const contactData = {
    email: contactFields.email,
    name: contactFields.name || null,
    phone: contactFields.phone || null,
    address: contactFields.address || null,
    organization_id: organizationId,
  };

  // Prepare additional_fields (all fields except standard ones)
  const additionalFields = { ...contactFields };
  delete additionalFields.email;
  delete additionalFields.name;
  delete additionalFields.phone;
  delete additionalFields.address;

  if (existingContact) {
    // Update existing contact
    const mergedAdditionalFields = {
      ...existingContact.additional_fields,
      ...additionalFields,
    };

    const { error: updateError } = await supabase
      .from("contacts")
      .update({
        ...contactData,
        additional_fields: mergedAdditionalFields,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingContact.id);

    if (updateError) throw updateError;

    // Link agent_chat_user to contact
    await supabase
      .from("agent_chat_users")
      .update({ contact_id: existingContact.id })
      .eq("id", agentChatUserId);
  } else {
    // Create new contact
    const { data: newContact, error: createError } = await supabase
      .from("contacts")
      .insert({
        ...contactData,
        additional_fields: additionalFields,
      })
      .select("id")
      .single();

    if (createError) throw createError;

    // Link agent_chat_user to contact
    await supabase
      .from("agent_chat_users")
      .update({ contact_id: newContact.id })
      .eq("id", agentChatUserId);
  }
}
```

## Validation and Testing Strategy

### Database Validation Scripts

**File**: `scripts/validate-contact-migration.sql`

```sql
-- Validate field_data_type migration
SELECT
  field_data_type,
  COUNT(*) as count
FROM form_fields
GROUP BY field_data_type;

-- Check for duplicate contact field types per agent
SELECT
  agent_id,
  field_data_type,
  COUNT(*) as count
FROM form_fields
WHERE field_data_type IN ('user_email', 'user_phone', 'user_name', 'user_address')
GROUP BY agent_id, field_data_type
HAVING COUNT(*) > 1;

-- Validate contact_fields JSON structure
SELECT
  id,
  contact_fields,
  jsonb_typeof(contact_fields) as type
FROM agent_chat_users
WHERE contact_fields IS NOT NULL
LIMIT 10;
```

### Edge Function Testing

**File**: `scripts/test-contact-extraction.ts`

```typescript
// Test script for validating contact field extraction
const testContactExtraction = async () => {
  const testConversationId = "test-conversation-id";
  const testAgentId = "test-agent-id";

  const response = await fetch("/functions/v1/extract-form-fields", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      conversationId: testConversationId,
      agentId: testAgentId,
    }),
  });

  const result = await response.json();
  console.log("Extraction result:", result);

  // Validate that contact fields were routed correctly
  // Check agent_chat_users.contact_fields was updated
  // Verify conversation_field_values only contains non-contact fields
};
```

## Rollback Procedures

### Emergency Rollback Script

**File**: `scripts/rollback-contact-migration.sql`

```sql
-- Rollback field_data_type changes
ALTER TABLE form_fields DROP COLUMN IF EXISTS field_data_type;
ALTER TABLE form_fields DROP COLUMN IF EXISTS contact_field_mapping;

-- Rollback contact_fields addition
ALTER TABLE agent_chat_users DROP COLUMN IF EXISTS contact_fields;

-- Drop indexes
DROP INDEX IF EXISTS idx_agent_contact_field_type;
DROP INDEX IF EXISTS idx_agent_chat_users_contact_fields_gin;
```

This roadmap provides a comprehensive, step-by-step implementation plan with specific code changes, validation steps, and rollback procedures for the Contact Field Architecture Overhaul.
