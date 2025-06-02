# Contacts & Inbox Data Consistency Fix

**Created:** 2024-12-18
**Last Updated:** 2024-12-18

## Problem

Data inconsistency between contacts and inbox pages in the ContactDetailsSidebar component:

1. **Contacts page**: Message count and time saved showing as 0/null even when they shouldn't be
2. **Inbox page**: Phone number displayed but showing as empty in contacts sidebar

## Root Cause Analysis

The issue was in how the contact service fetched data vs. how the inbox service fetched data:

### Before Fix - Contact Service Issues:
- Only fetched basic conversation fields, missing `estimated_time_saved`
- Hardcoded `message_count: 0` and `estimated_time_saved: null` in `handleContactClick`
- No actual message counting like the inbox service

### Before Fix - Inbox Service Working Correctly:
- Used `get-inbox-conversations` Edge Function that properly calculated message counts
- Fetched complete conversation data including `estimated_time_saved`

## Solution Implementation

### 1. Enhanced Contact Service (`src/services/contactService.ts`)

**Added message counting logic:**
```typescript
// Calculate message counts for all conversations in batches (similar to inbox service)
const messageCountMap: Record<string, number> = {};
const conversationIds = validConversations.map((conv) => conv.id);

// Process in batches to avoid query limits
const BATCH_SIZE = 50;
for (let i = 0; i < conversationIds.length; i += BATCH_SIZE) {
  const batchIds = conversationIds.slice(i, i + BATCH_SIZE);
  const { data: messageData } = await supabase
    .from("messages")
    .select("conversation_id, id")
    .in("conversation_id", batchIds);

  if (messageData) {
    // Group by conversation_id and count
    messageData.forEach((msg) => {
      if (!messageCountMap[msg.conversation_id]) {
        messageCountMap[msg.conversation_id] = 0;
      }
      messageCountMap[msg.conversation_id]++;
    });
  }
}
```

**Updated conversation query to include estimated_time_saved:**
```typescript
const { data: convData, error: convError } = await supabase
  .from("conversations")
  .select(
    `id, created_at, state, agent_id, agent_chat_user_id,
     priority, intent, next_step, sentiment, tags, user_type,
     extracted_fields_status, extracted_information_status,
     estimated_time_saved,  // <- Added this field
     agent_chat_users ( id, name, email, phone )`
  )
```

**Updated Contact interface:**
```typescript
export interface Contact {
  // ... existing fields
  message_count?: number;
  estimated_time_saved?: number | null;
}
```

### 2. Fixed Contacts Page Data Mapping (`src/pages/Contacts.tsx`)

**Before:**
```typescript
estimated_time_saved: null, // Not available in contact data
message_count: 0 // Not available in contact data - could be fetched separately if needed
```

**After:**
```typescript
estimated_time_saved: contact.estimated_time_saved, // Now properly passed from contact service
message_count: contact.message_count || 0 // Now properly passed from contact service
```

## Database Schema Reference

The `estimated_time_saved` field exists in the `conversations` table:

```typescript
conversations: {
  Row: {
    estimated_time_saved: number | null
    // ... other fields
  }
}
```

## Benefits

1. **Data Consistency**: Both contacts and inbox pages now show the same accurate data
2. **Real Message Counts**: Actual message counts are calculated and displayed
3. **Time Saved Visibility**: `estimated_time_saved` is properly fetched and displayed
4. **Performance**: Uses batch processing for message counting to handle large datasets efficiently

## Files Modified

- `src/services/contactService.ts` - Enhanced to fetch message counts and estimated_time_saved
- `src/pages/Contacts.tsx` - Updated handleContactClick to pass real data instead of hardcoded values

## Testing

After this fix:
- Contacts page sidebar should show accurate message counts
- Contacts page sidebar should show actual time saved values (when available)
- Data should be consistent between contacts and inbox pages
- Phone numbers should display correctly in both contexts

## Related Issues

This fix resolves the organization isolation security issue where the contacts service now properly filters by organization_id when fetching agent_chat_users. 