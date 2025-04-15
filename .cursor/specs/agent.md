# Agent Spec

## Purpose

This document serves as the canonical, living specification for the `agent` entity in our application. It is updated as we learn, design, and implement new features related to agents.

---

## 1. Agent: Definition

An **agent** is a core, extensible entity representing an autonomous or semi-autonomous actor in the system. Agents can be user-facing, admin-facing, or serve as templates for new agents.

---

## 2. Database Schema (Supabase: `public.agents`)

| Field                 | Type          | Description                                           |
| --------------------- | ------------- | ----------------------------------------------------- |
| id                    | string (UUID) | Primary key                                           |
| title                 | string        | Descriptive title (required)                          |
| agent_name            | string/null   | Friendly display name                                 |
| description           | string/null   | Short description of the agent's purpose/capabilities |
| instructions          | string/null   | Detailed instructions for agent behavior              |
| restrictions          | string/null   | Any restrictions or limitations                       |
| notification_email    | string/null   | Email for notifications                               |
| is_active             | boolean/null  | Whether the agent is active                           |
| is_public             | boolean/null  | Whether the agent is public                           |
| is_template           | boolean/null  | Whether this agent is a template                      |
| welcome_message       | string/null   | Message shown to users at first interaction           |
| thank_you_message     | string/null   | Message shown at the end of an interaction            |
| conversation_starters | string[]/null | Suggested prompts for users to start a conversation   |
| banner                | string/null   | URL or reference to a banner image                    |
| avatar_url            | string/null   | URL to the agent's avatar                             |
| category              | string/null   | Category or template category                         |
| goal                  | string/null   | Primary purpose (e.g., "support", "form", "outcome")  |
| contact_info          | JSON/null     | Contact details, possibly structured                  |
| organization_id       | string (UUID) | Foreign key to organizations                          |
| created_by            | string (UUID) | User who created the agent                            |
| created_at            | string        | Timestamp                                             |
| updated_at            | string        | Timestamp                                             |
| public_id             | string/null   | Public-facing UUID                                    |

---

## 3. Template Agents

- Agents with `is_template = true` are considered templates and are shown in the "Templates" tab on `/agents`.
- Template categories are managed in the `template_categories` table and referenced by the `category` field.

---

## 4. Relationships

- **Organizations**: Each agent belongs to an organization (`organization_id`).
- **Form Fields**: The `form_fields` table can be linked to agents for custom input fields.
- **Usage Stats**: The `agent_usage_stats` table tracks usage metrics per agent.
- **Conversations**: The `conversations` table links user interactions to agents.

---

## 5. Frontend/UX Notes

- Agents are created, edited, and previewed via the `/agents` UI.
- Templates are selectable for new agent creation.
- Agents can have custom welcome/thank you messages, conversation starters, and banners.

---

## 6. Extensibility

- The schema is designed to be flexible for future features (e.g., more metadata, new relationships, richer instructions).
- This document should be updated as new properties or behaviors are added.

---

## 7. Open Questions / TODO

- [ ] Document agent lifecycle (creation, activation, archiving, etc.)
- [ ] Specify validation rules for each property
- [ ] Add example agent JSON
- [ ] Document permissions and access control

---

## 8. Revision History

- 2024-04-14: Initial spec created from database and code review

---

> This document is a living spec. Update it as the agent model evolves.
