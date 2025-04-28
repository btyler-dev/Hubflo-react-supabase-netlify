# Message Structure Documentation

**Created:** 2025-04-22
**Last Updated:** 2025-04-22


## Database Schema vs. TypeScript Types

There's a mismatch between the TypeScript types and the actual database schema for the `messages` table:

- The TypeScript types in some places expect a `role` field
- The actual database uses a `sender_type` field which is an enum with values: "ai", "user", or "agent_chat_user"

## Changes Made

1. **Fixed extract-form-fields function**:

   - Updated message mapping to use `sender_type` instead of `role` for determining message author
   - Changed: `msg.role === "assistant"` to `msg.sender_type === "ai"`
   - Added documentation in system prompts to clarify message structure

2. **Updated chat-with-agent function**:
   - Added a "DATABASE STRUCTURE NOTE" section to the system message
   - Explained how messages are stored and how extraction relies on consistent responses

## Message Mapping

| Database (`sender_type`) | OpenAI API (`role`) | UI (`type`) |
| ------------------------ | ------------------- | ----------- |
| "ai"                     | "assistant"         | "agent"     |
| "user"                   | "user"              | "user"      |
| "agent_chat_user"        | "user"              | "user"      |

## Additional Notes

- When storing system messages, they use `sender_type: "ai"` with metadata `{ is_system_message: true }`
- The `messages.ts` service properly handles these conversions when saving messages
- The form field extraction function now properly maps between database structure and OpenAI API expectations

This update ensures that all components of the system properly understand the message structure and handle the conversion between database schema and API formats correctly.
