# Project Specification: FirmAgent AI Builder

**Version:** 1.0 (Initial Draft)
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

- **Dashboard:** Central hub for creating and managing AI agents.
- **Agent Customization:**
  - Settings: Name, description, instructions (prompts), welcome messages.
  - Knowledge Base: Ability to add specific knowledge items.
  - Rules: Define conditional behavior (e.g., "If user asks X, then do Y").
  - Form Fields: Define fields to collect during conversations.
- **Agent Sharing:** Deploy agents via shareable links or embeddable chat bubbles.
- **Preview:** Ability to test/preview agent behavior.

### 4.2. AI & Data Integration

- **OpenAI:** Generate conversational responses based on user input, agent instructions, knowledge base, rules, and conversation history.
- **Firecrawl:** Extract content from user-provided website URLs to supplement the agent's knowledge base.
- **Supabase DB:** Store user accounts, organization details, agent configurations (instructions, settings, rules, knowledge, form fields), conversation history, and potentially scraped data.

### 4.3. User & Conversation Management

- **Authentication:** User registration, login, password management via Supabase Auth.
- **Conversation Handling:**
  - Initiate and manage chat sessions between end-users and AI agents.
  - Conversation state management (open, completed).
  - Auto-closure based on inactivity or agent/user action.
  - Dynamic collection of pre-defined form fields during the conversation flow.

### 4.4. Deployment & Environment

- **Supabase CLI:** Used for managing migrations and potentially function deployments.
- **Branching:** Use of Supabase branches for development/testing vs. production environments.
- **Edge Functions:** Deployed via Supabase dashboard (currently using a combined file approach).

### 4.5. Basic Tracking & Security

- **Tracking:** Basic implementation for tracking user interactions (details TBC).
- **Security:** Basic measures assumed (details TBC), leveraging Supabase's built-in features. JWT verification for protected edge functions.

## 5. Future Enhancements / Roadmap Considerations

- **Robust Backend:** Develop a more structured backend approach, potentially moving away from the combined edge function for better maintainability and testing.
- **Template Management:** Create and manage master prompts and agent templates.
- **Staging Environment:** Establish a dedicated staging environment mirroring production for pre-release testing.
- **UI/UX Improvements:** Enhance responsiveness and overall user experience based on feedback.
- **Analytics:** Implement more detailed tracking and analytics for agent usage and user interactions.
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
