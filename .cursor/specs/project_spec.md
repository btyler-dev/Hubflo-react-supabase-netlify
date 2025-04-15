# Project Specification: FirmAgent AI Builder

**Version:** 1.1 (Updated with DB Schema Details)
**Date:** 2024-07-27

## 1. Project Overview

The project involves developing an AI agent builder application named FirmAgent. This application allows users, particularly service businesses (e.g., law firms, consulting agencies, real estate), to create, customize, manage, and deploy AI agents for tasks like client intake, onboarding, support, and potentially offboarding.

## 2. Goals

- Provide a user-friendly interface for creating and managing AI agents without requiring deep technical knowledge.
- Enable customization of agent behavior, knowledge, and appearance.
- Integrate seamlessly with relevant external services (AI models, web scraping, payments, email).
- Ensure basic security and reliability for user data and agent interactions.
- Lay the foundation for future enhancements like advanced analytics, role-based access, and template management.

## 3. Technology Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Shadcn UI (implied)
- **Backend Platform:** Supabase
  - Database: Supabase Postgres
  - Authentication: Supabase Auth
  - Serverless Functions: Supabase Edge Functions (Deno runtime)
- **AI Integration:** OpenAI (GPT models, specifically `gpt-4o` mentioned)
- **Web Scraping:** Firecrawl
- **Payment Processing:** Stripe
- **Email Service:** Resend
- **State Management (Frontend):** TanStack Query (React Query), React Context (likely for Auth)
- **Routing (Frontend):** React Router
- **Linting/Formatting:** ESLint, Prettier

## 4. Core Features

### 4.1. User Interface & Agent Management

- **Dashboard:** Central hub for creating and managing AI agents (linked to `agents` table).
- \*\*Agent Customization (stored in `agents` table):
  - Settings: `title`, `agent_name`, `description`, `avatar_url`, `banner`, `welcome_message`, `conversation_starters`, `goal`, `category`, `notification_email`, `thank_you_message`, `is_active`, `is_public`.
  - Core AI Behavior: `instructions`, `restrictions`.
- **Organization Settings (stored in `organizations` table):**
  - Branding: `name`, `logo_url`, `banner_url`, `brand_color`, `website`.
  - Business Context: `business_overview`, `services_overview`, `contact_info` (JSON), `legal_disclaimer`.
  - Default AI Behavior: `general_instructions`, `general_restrictions`, `tone_of_voice`, `response_length` (with corresponding descriptions).
- \*\*Knowledge Base (linked to `organizations` via `knowledge_items` table):
  - Manage text content, URLs, or uploaded files (`file_path`, `file_type`, etc.) with `title`, `content`, `type`, `is_active` status.
- \*\*Rules (linked to `organizations` via `rules` table):
  - Define conditional behavior with `when_condition` and `then_action` fields.
- \*\*Form Fields (linked to `agents` via `form_fields` table):
  - Define fields to collect during conversations with `title`, `instructions`, `is_required` status, and `position` for ordering.
- **Agent Sharing:** Deploy agents via shareable links (using `agents.public_id`) or embeddable chat bubbles.
- **Preview:** Ability to test/preview agent behavior.

### 4.2. AI & Data Integration

- **OpenAI:** Generate conversational responses based on user input and context assembled from `agents`, `organizations`, `knowledge_items`, `rules`, `form_fields`, and `messages` tables.
- **Firecrawl:** Extract content from `organizations.website` or other URLs to populate/update `knowledge_items` (potentially storing raw content in `organizations.website_content` or `knowledge_items.content`).
- **Supabase DB - Key Tables:**
  - `profiles`: Stores registered user data (linked to Supabase Auth users), including `full_name`, `email`, `avatar_url`, and relationship to `organizations`.
  - `organizations`: Stores details about the user's company/firm, including branding, default instructions/restrictions, tone, rules, and knowledge.
  - `agents`: Defines individual AI agents, their specific instructions, settings, and links to an `organization`.
  - `knowledge_items`: Stores chunks of knowledge (text, file references, URLs) linked to an `organization`.
  - `rules`: Stores conditional logic rules linked to an `organization`.
  - `form_fields`: Defines data points to be collected by an `agent`.
  - `conversations`: Tracks individual chat sessions, linked to an `agent` and potentially a `profiles` user or an anonymous `agent_chat_users`.
  - `messages`: Stores individual messages within a `conversation`, including `content`, `sender_type` (ai, user, agent_chat_user), and `openai_message_id`.
  - `conversation_field_values`: Stores the actual data collected for specific `form_fields` during a `conversation`.
  - `agent_chat_users`: Represents end-users interacting with public agents (can be anonymous or identified).
  - `agent_usage_stats`: Tracks metrics like message counts and tokens per agent per day.

### 4.3. User & Conversation Management

- **Authentication (`profiles`, Supabase Auth):** User registration, login, password management. Profiles are linked to `organizations`.
- **End-User Representation (`agent_chat_users`):** Manages users interacting with public agents, storing email/name if provided.
- \*\*Conversation Handling (`conversations`, `messages`, `conversation_field_values`):
  - Initiate chat sessions (`conversations` table linked to `agents` and `agent_chat_users`).
  - Store messages (`messages` table with `sender_type` enum).
  - Manage conversation `state` (e.g., 'open', 'completed').
  - Auto-closure based on inactivity or AI/user action (updates `conversations.state`).
  - Dynamic collection of pre-defined `form_fields`, storing results in `conversation_field_values`.

### 4.4. Deployment & Environment

- **Supabase CLI:** Used for managing database `migrations` and potentially deploying edge functions or DB functions (`create_organization`, `get_organization_by_id`, etc.).
- **Branching:** Use of Supabase branches for development/testing vs. production environments.
- **Edge Functions:** Deployed via Supabase dashboard (currently using a combined file approach).

### 4.5. Basic Tracking & Security

- **Tracking (`agent_usage_stats`):** Captures daily conversation counts, message counts, and token usage per agent.
- **Security:** Leverage Supabase Auth and Row Level Security (RLS) policies on tables (e.g., ensuring users can only access data for their `organization_id`). JWT verification for protected edge functions.

## 5. Future Enhancements / Roadmap Considerations

- **Robust Backend:** Develop a more structured backend approach, potentially moving away from the combined edge function for better maintainability and testing.
- **Template Management:** Could involve leveraging the `agents.is_template` flag and potentially the `template_categories` table.
- **Staging Environment:** Establish a dedicated staging environment mirroring production for pre-release testing.
- **UI/UX Improvements:** Enhance responsiveness and overall user experience based on feedback.
- **Analytics:** Expand on `agent_usage_stats` or create new tables/views for more detailed analytics.
- **Role-Based Access Control (RBAC):** Allow multiple users within an organization with different permission levels.
- **Testing Framework:** Implement a comprehensive testing strategy (unit, integration, E2E).

## 6. Working Structure & Collaboration

- **Lead Developer:** Munyaradzi (working autonomously).
- **Communication:** Slack (primary), Notion (task management).
- **Status:** Early stages, focus on core feature completion for initial public release.

## 7. Relation to Rules (`.cursor/rules/`)

This specification provides the context for applying the defined rules:

- **Core Standards (`0xx`):** Ensure consistency and readability crucial for a growing project.
- **Tool Configs (`1xx`):** Align linting, TypeScript, and styling tools with the chosen tech stack.
- **Testing Rules (`3xx`):** Address the need for a testing framework (currently a gap).
- **Language/Framework Rules (`1xxx`, `2xxx`):** Enforce best practices for TypeScript, React, Supabase, etc., as used in the stack.
- **Workflow Rules (`8xx`):** Define processes relevant to autonomous development moving towards potential collaboration (e.g., PR checks).
- **Templates (`9xx`):** Speed up development of common patterns (components, hooks) within the defined structure.
