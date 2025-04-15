# Tasks for Today

## Priority 1: Core Conversation Flow (Edge Function & Frontend)

- [ ] Update the chat edge function endpoint to use the latest (e.g., `chat-with-agent-v2`).
- [ ] Ensure the frontend sends all required information to the AI in each call:
  - [ ] Agent information (instructions, restrictions, etc.)
  - [ ] Organization information (all relevant org fields)
  - [ ] All knowledge snippets
  - [ ] All rules
  - [ ] Form fields (array of inputs, with name, required status, instructions, and a pre-prompt for collection)
- [ ] Structure the prompt sent to the AI clearly and robustly in code (so it's easy to understand and maintain).
- [ ] Support sending the previous response ID to the Responses API if required for context continuity.
- [ ] Add support for web search setting in the payload (if not already present).
- [ ] Ensure the function to end the conversation is included and handled:
  - [ ] AI can trigger a "close conversation" function (button in chat, handled in code to end the conversation)
- [ ] Ensure the function to set form fields is included and handled.
- [ ] Review and test the entire flow: starting a conversation, having a conversation, ending the conversation, and collecting form fields.

## Future/Secondary (not for today, but to keep in mind)

- [ ] Consider setting up embeddings for more robust context handling.
- [ ] Backend for managing prompt structure (for future, not today).
- [ ] Settings, plans, and other non-core features.
