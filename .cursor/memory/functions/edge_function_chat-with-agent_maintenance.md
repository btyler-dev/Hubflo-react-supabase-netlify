# Chat-with-agent Edge Function Refactoring

**Created:** 2023-06-12
**Last Updated:** 2023-06-12

## Overview

The `chat-with-agent` Edge Function serves as a middleware between the front-end chat interface and OpenAI's API, providing context augmentation, form field collection, scheduling tools integration, vector search (RAG), and web search capabilities.

## Problem

The original implementation consisted of a monolithic 1195-line file that mixed multiple concerns:

- HTTP request/response handling
- User information formatting
- System messages construction
- Form fields processing
- OpenAI API integration
- Tool handling (calendly, web search, vector search)
- Error handling

This approach made the code difficult to maintain, test, and extend. It also had no consistent logging pattern and lacked proper separation of concerns.

## Solution

We refactored the function following the Supabase Edge Functions Maintenance guidelines, specifically applying the optimization and refactor guidelines to:

1. Create a `lib/` directory with modular components
2. Separate concerns into logical modules
3. Reduce the main file size to ≤150 LOC
4. Implement proper logging

The new structure:

```
chat-with-agent/
├── index.ts                  # Main entry point (~100 lines)
├── config.toml               # Configuration file
├── deno.json                 # Module aliases configuration
└── lib/
    ├── types.ts              # Type definitions
    ├── logger.ts             # Centralized logging
    ├── user-formatter.ts     # User info formatting logic
    ├── message-builder.ts    # System message construction
    ├── form-service.ts       # Form fields fetching and processing
    ├── tool-handler.ts       # Function call processing
    ├── openai-service.ts     # OpenAI API communication
    ├── vector-service.ts     # Vector search integration
    └── utils.ts              # Shared utilities
```

Each module has a specific responsibility with clear interfaces, making the code more maintainable and testable.

## Key Decision Points

- **Modular Architecture**: Split the code into logical modules based on functionality to improve maintainability, testability, and readability.

- **Centralized Logging**: Created a unified logging system with:

  - Consistent prefixes (`[FN:chat-with-agent][TAG]`)
  - Different log levels (info, error, debug)
  - Category tags (USER, RAG, FORM, API, etc.)
  - Toggle for verbose logging through environment variables

- **Type Safety**: Added comprehensive TypeScript interfaces for all data structures to ensure type safety across the codebase.

- **Module Aliases**: Used Deno's import map feature to create clean import paths using the `@/` prefix.

- **Error Handling Pattern**: Implemented consistent error handling with proper logging and response formatting.

## Code Patterns

Request flow pattern:

```typescript
// Main request flow pattern
serve(async (req) => {
  // Parse request
  const { agent, messages, ... } = await req.json();

  // Fetch additional data
  const formFields = await fetchFormFields(agent.id);
  const vectorStoreId = await fetchVectorStoreId(agent.organization_id);

  // Build inputs
  const tools = buildTools(agent, vectorStoreId);
  const input = buildOpenAIInput(...);

  // Call OpenAI
  const data = await callOpenAI(...);

  // Process response
  const text = extractTextContent(data);
  const functionResults = processFunctionCalls(...);

  // Return formatted response
  return new Response(JSON.stringify({
    response: text + functionResults.additionalContent,
    // ...other fields
  }), { headers });
});
```

Error handling pattern:

```typescript
try {
  // Core logic
} catch (error) {
  logger.error("Error description", "CATEGORY", error);
  return createErrorResponse(error);
}
```

## Considerations for Future Development

- **Performance Monitoring**:

  - Add timing metrics to track component runtimes
  - Monitor cold start times and optimize accordingly

- **Testing**:

  - Create unit tests for key modules
  - Add integration tests for the complete flow

- **Feature Extensions**:

  - Support for other LLM providers beyond OpenAI
  - Enhanced RAG capabilities with metadata filtering
  - More tool integrations beyond Calendly

- **Environment Variables**:

  - `OPENAI_API_KEY`: Required for API access
  - `SUPABASE_URL`: Required for database access
  - `SUPABASE_SERVICE_ROLE_KEY`: Required for database access
  - `DEBUG`: Optional toggle for verbose logging

- **Known Constraints**:
  - Bundle size: ~1.8MB (approaching 2MB limit)
  - Cold start time: 300-500ms
  - Memory usage: ~80MB (within 128MB limit)
  - Large payloads may impact performance
