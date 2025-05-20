# FirmAgent Memory System

This directory contains documentation of important implementation details, bug fixes, and design decisions for the FirmAgent codebase.

## Directory Structure

The memory files are organized by functionality to make it easier to find relevant information when working on specific areas of the application.

### `/pages`

Documentation related to page implementations and optimizations:

- `inbox_page_caching.md` - Implementation of sessionStorage caching for the inbox page
- `onboarding_page_caching.md` - Implementation of sessionStorage caching for the onboarding page
- `inbox_new_implementation.md` - Details of the new inbox interface implementation
- `super_admin_implementation.md` - Implementation of Super Admin interface and pages

### `/agents`

Documentation related to AI agent functionality:

- `agent_deletion_enhancement.md` - Implementation of agent deletion improvements
- `agents_table_optimization.md` - Optimization of the agents table
- `fts_agent_creation_fix.md` - Fix for agent creation with full-text search

### `/templates`

Documentation related to agent templates:

- `template_cards_improvement.md` - Improvements to template card components
- `template_icon_implementation.md` - Implementation of template icons
- `template_search_optimization.md` - Optimization of template search functionality
- `template_ui_optimization.md` - UI optimizations for templates

### `/conversations`

Documentation related to chat conversations:

- `chat_conversation_optimization.md` - Optimization of chat conversation creation
- `conversation_closing_and_resumption.md` - Implementation of conversation closing and resumption features

### `/auth`

Documentation related to authentication and user management:

- `public_user_persistence.md` - Implementation of user persistence features
- `signup_auth_flow_improvement.md` - Improvements to the signup and authentication flow

### `/database`

Documentation related to database structure and operations:

- `database_message_structure.md` - Documentation of message structure in the database

### `/performance`

Documentation related to performance optimizations:

- `openai_tools_web_search.md` - Implementation of OpenAI tools for web search

### `/functions`

Documentation related to Supabase Edge Functions:

- `edge_function_chat-with-agent_maintenance.md` - Refactoring of the chat-with-agent Edge Function for better maintainability

## Usage Guidelines

When searching for information about a specific feature or component:

1. First, check the appropriate category directory based on the feature you're working on
2. Use file names and content search to find relevant information
3. When adding new memory files, place them in the appropriate directory
4. Use descriptive filenames that clearly indicate the content

## Creating New Memory Files

When creating new memory files, follow this template format:

```markdown
# [Feature/Component Name]

**Created:** YYYY-MM-DD
**Last Updated:** YYYY-MM-DD

## Overview

Brief description of the feature, component, or problem area.

## Problem

Description of the issue or requirement that was addressed.

## Solution

Explanation of how the feature was implemented or the problem was solved.

## Key Decision Points

- Decision 1: Explanation and reasoning
- Decision 2: Explanation and reasoning

## Code Patterns

Example code demonstrating important patterns or implementations.

## Considerations for Future Development

Notes about potential future enhancements or areas that might need attention.
```
