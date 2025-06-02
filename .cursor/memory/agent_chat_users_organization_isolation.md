# Agent Chat Users Organization Isolation Fix

**Created:** 2025-01-01
**Priority:** CRITICAL SECURITY FIX

## Problem Identified

A critical security vulnerability was discovered where `agent_chat_users` were not properly isolated by organization. Users with the same email address could access conversations from different organizations.

### Issue Details

1. **Cross-Organization Data Leakage**: The `agent_chat_users` table had no `organization_id` field
2. **Email-Based Lookup**: The `useAgentChatUser` hook was looking up users by email only, without organization filtering
3. **Duplicate User Creation**: Users with same email in different organizations created separate records but weren't properly isolated

### Example of the Issue

- User "hak@example.com" exists in Organization A (ID: `org-a`)
- Same user starts chat in Organization B (ID: `org-b`) 
- System would find existing user from Organization A
- User could potentially access conversations meant for Organization A

## Solution Implemented

### 1. Database Schema Changes

```sql
-- Add organization_id column to agent_chat_users (nullable for existing data)
ALTER TABLE agent_chat_users 
ADD COLUMN organization_id UUID REFERENCES organizations(id);

-- Create index for performance
CREATE INDEX idx_agent_chat_users_org_email 
ON agent_chat_users(organization_id, email);
```

### 2. Database Types Updated

Updated `src/types/database.types.ts` to include:
- `organization_id: string | null` in Row, Insert, Update interfaces
- Foreign key relationship to organizations table

### 3. Hook Modifications

Modified `src/hooks/chat/useAgentChatUser.ts`:

**Before:**
```typescript
const { data: existingUsers } = await supabase
  .from('agent_chat_users')
  .select('*')
  .eq('email', email)
```

**After:**
```typescript
const { data: existingUsers } = await supabase
  .from('agent_chat_users')
  .select('*')
  .eq('email', email)
  .eq('organization_id', agent.organization_id) // ORGANIZATION FILTERING
```

### 4. New User Creation

New users now include organization_id:
```typescript
const newUserData = {
  name: agentChatUserData.name || null,
  email: agentChatUserData.email || null,
  phone: agentChatUserData.phone || null,
  organization_id: agent.organization_id, // REQUIRED FOR NEW USERS
  // ... other fields
};
```

### 5. Context Integration

Updated `ChatContext.tsx` to pass agent to the hook:
```typescript
const { agentChatUser, setAgentChatUser } = useAgentChatUser(isPublic, userInfo, agent);
```

## Benefits of This Fix

1. **Security**: Complete organization isolation - users can only access data from their organization
2. **Data Integrity**: Prevents accidental cross-organization data access
3. **Compliance**: Ensures proper data separation for multi-tenant architecture
4. **Performance**: Queries are more efficient with organization filtering

## Migration Strategy

- Column added as nullable to avoid breaking existing data
- Existing records with null organization_id will need manual cleanup
- Future enforcement can be added once all records are migrated

## Testing Considerations

- Test user lookup with same email across different organizations
- Verify new user creation includes organization_id
- Confirm existing conversations remain accessible to correct users
- Test edge cases with anonymous users

## Future Improvements

1. Add NOT NULL constraint after data migration
2. Add RLS policies for additional database-level security
3. Consider adding organization_id to other user-related tables
4. Implement audit logging for cross-organization access attempts

## Related Files

- `src/types/database.types.ts` - Database type definitions
- `src/hooks/chat/useAgentChatUser.ts` - User lookup and creation logic
- `src/contexts/ChatContext.tsx` - Chat context provider
- Database migration: `ALTER TABLE agent_chat_users ADD COLUMN organization_id UUID` 