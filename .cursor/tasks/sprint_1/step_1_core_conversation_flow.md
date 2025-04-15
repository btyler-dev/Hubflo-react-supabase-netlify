---
status: todo
priority: P1
assignee: Munyaradzi
---

# Task: Implement Core Conversation Flow

**Goal:** Ensure the primary chat functionality works correctly, sending all necessary context to the AI and handling the conversation lifecycle.

## Checklist

- [ ] **Endpoint:** Update the chat edge function endpoint in frontend calls to use the latest version (e.g., `chat-with-agent-v2`). Verify the target function exists and is deployed.
- [ ] **Payload - Context:** Ensure the frontend API call gathers and sends all required information to the AI:
  - [ ] Agent: instructions, restrictions, etc.
  - [ ] Organization: all relevant fields (name, etc.)
  - [ ] Knowledge: all active snippets.
  - [ ] Rules: all active rules.
  - [ ] Form Fields: Array of field definitions (name, required, instructions) with a clear pre-prompt for the AI on how to collect them.
- [ ] **Payload - API Features:**
  - [ ] Send `previous_response_id` if available (from the last AI turn) to maintain context via Responses API.
  - [ ] Include a flag/setting for enabling web search based on agent configuration.
- [ ] **Prompt Structure:** Refactor the code that builds the system prompt (within the edge function or frontend before sending) to be clear, modular, and maintainable.
- [ ] **Function Calling - End Conversation:**
  - [ ] Ensure the `close_conversation` tool/function definition is sent to the AI.
  - [ ] Implement frontend logic: When the AI suggests ending the conversation (e.g., by generating a specific marker or calling the function), display a button or mechanism for the user to confirm.
  - [ ] On user confirmation, call the necessary backend/Supabase function to update the conversation state to `completed`.
- [ ] **Function Calling - Set Form Fields:** (Clarify if this is a separate function call or handled via prompt instructions - assume prompt for now based on meeting notes). Ensure the AI understands how to extract and potentially confirm form field data based on the prompt.
- [ ] **Testing:** Perform end-to-end testing of the chat flow:
  - Start a new conversation.
  - Verify context (instructions, knowledge, rules) influences responses.
  - Test form field collection.
  - Test ending the conversation via AI suggestion/button.

## Notes

- Reference `combined-edge-function.ts` (or its modular equivalent in `supabase/functions/`) for prompt building logic.
- Reference frontend code making the API call (likely in `src/hooks/chat/` or similar).
- Consider potential prompt length limitations.
