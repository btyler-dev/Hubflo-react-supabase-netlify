# Public Agent User Persistence Implementation

**Created:** 2025-04-22
**Last Updated:** 2025-04-22


## Overview

This document outlines the implementation of robust user persistence for public agents, designed to ensure consistent user identification across sessions and proper linkage between users and their conversations.

## Problem Statement

Before this implementation, public agent chat had several limitations:

- User information (name, email) was only stored in localStorage
- Conversations were not consistently linked to specific users across sessions
- Users were recreated as new anonymous entities if they cleared browser data

## Implementation Details

The solution implements a dual storage approach:

1. **Database Storage**:

   - All user information is stored in the `agent_chat_users` table
   - Each user is properly linked to conversations via `agent_chat_user_id` in the `conversations` table
   - User records include name, email, and an `is_anonymous` flag

2. **LocalStorage Persistence**:

   - User information continues to be stored in localStorage for quick access
   - The user's database ID is now also stored in localStorage using `agent_chat_user_id_${publicId}` keys
   - This allows the system to retrieve the correct user record across sessions

3. **Key Components**:
   - `usePublicAgentAuth` hook manages user info and saving to both localStorage and database
   - `useMessageSending` hook retrieves existing users by ID when creating conversations
   - Components pass the user ID along with other user info to ensure proper conversation linkage

## Benefits

This implementation:

- Creates a consistent user experience across sessions
- Maintains conversation history properly linked to users
- Enables potential future features like user account linking
- Preserves the existing database schema while improving data consistency
- Allows for analytics on public agent usage by tracking specific users

## Technical Details

- User information is saved to database immediately upon form submission
- User IDs are persisted in localStorage for session correlation
- When conversations are created, they're linked to the correct user record
- Welcome messages are properly saved to the database with user attribution

## Future Enhancements

- Potential linking to authenticated accounts if a user later registers
- Improved analytics based on user interaction patterns
- Multi-device user correlation (would require opt-in tracking)
