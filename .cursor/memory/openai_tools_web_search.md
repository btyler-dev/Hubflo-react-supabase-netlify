# OpenAI Responses API – Web Search Tool Integration

**Created:** 2024-06-14
**Last Updated:** 2024-06-14
**Updated:** 2024-06-15 (added implementation details, code examples, and debugging info)

## Overview

The OpenAI _Responses_ API supports a built-in `web_search_preview` tool that allows models to retrieve up-to-date information from the public internet during a conversation. The model autonomously decides when a live search is helpful, calls the tool, and then incorporates the returned results into its final answer.

This document captures the core workflow, request/response formats, and best-practice guidelines so we can implement and reason about web-augmented agents consistently across our codebase.

## Why It Matters

1. **Fresh data** – enables answers with information beyond the model's training cut-off
2. **Transparency** – provides citations (URLs + snippets) that can be surfaced to end-users
3. **Chain-of-thought safety** – the model's tool call + result exchange is explicit; we control which data is injected

## Request Structure

When calling `POST https://api.openai.com/v1/responses`, include a `tools` array:

```jsonc
{
  "model": "gpt-4.1",
  "tools": [
    {
      "type": "web_search_preview",
      "search_context_size": "medium" // Optional: low, medium (default), high
    }
  ],
  "input": "What was a positive news story from today?"
}
```

### Parameters

| Field                 | Description                                                                         |
| --------------------- | ----------------------------------------------------------------------------------- |
| `type`                | Must be `"web_search_preview"`                                                      |
| `search_context_size` | (Optional) Amount of context from search results: "low", "medium" (default), "high" |
| `user_location`       | (Optional) A location object to refine geographic search results                    |

### User Location Format (Optional)

```jsonc
"user_location": {
  "type": "approximate",
  "country": "US",     // Two-letter ISO country code
  "city": "Seattle",   // Free text string
  "region": "Washington", // Free text string
  "timezone": "America/Los_Angeles" // IANA timezone
}
```

## Response Structure

The OpenAI response will include two key components:

1. **Web Search Call**: An object with information about the search that was performed

```jsonc
{
  "type": "web_search_call",
  "id": "ws_67c9fa0502748190b7dd390736892e100be649c1a5ff9609",
  "status": "completed"
}
```

2. **Assistant Message**: Contains the text response and annotations for cited sources

```jsonc
{
  "id": "msg_67c9fa077e288190af08fdffda2e34f20be649c1a5ff9609",
  "type": "message",
  "status": "completed",
  "role": "assistant",
  "content": [
    {
      "type": "output_text",
      "text": "According to recent reports...",
      "annotations": [
        {
          "type": "url_citation",
          "start_index": 120,
          "end_index": 125,
          "url": "https://example.com/news/article",
          "title": "Example News Article"
        }
      ]
    }
  ]
}
```

## URL Citations

The model will include inline citations in its responses. These citations need to be:

1. Made clearly visible in the UI
2. Clickable to the source URL
3. Properly displayed to attribute sources

## Cost and Performance Considerations

The `search_context_size` parameter impacts:

- **Cost**: Higher context sizes cost more. See OpenAI's pricing page.
- **Quality**: Higher sizes generally provide better answers.
- **Latency**: Higher sizes may increase response time.

Note that search tokens don't affect the main model's context window and aren't carried over between turns.

## Limitations

- Not supported in all models (e.g., not in `gpt-4.1-nano`)
- Subject to rate limits
- Limited to a context window size of 128,000 tokens even with larger models

## Implementation in Our Codebase

### Database Schema

Added a column to the `agents` table to track whether web search is enabled:

```sql
-- Migration file: 20240614_add_allow_web_search_to_agents.sql
ALTER TABLE agents
ADD COLUMN IF NOT EXISTS allow_web_search VARCHAR(10) NOT NULL DEFAULT 'disabled';

-- Add comment to the column
COMMENT ON COLUMN agents.allow_web_search IS 'Controls whether this agent can use web search capabilities. Values: disabled, enabled. Default: disabled';

-- Create check constraint to limit values to disabled/enabled
ALTER TABLE agents
ADD CONSTRAINT agents_allow_web_search_check
CHECK (allow_web_search IN ('disabled', 'enabled'));
```

### Edge Function Implementation

In `supabase/functions/chat-with-agent/index.ts`, we added the following code to conditionally enable web search:

```typescript
// Add the OpenAI web search tool if enabled for this agent
const tools = [closeConversationTool];

// Check if web search is enabled for this agent
if (agent.allow_web_search === "enabled") {
  // Log when web search is enabled
  console.log(`[DEBUG-WEB-SEARCH] Enabling web search for agent ${agent.id}`);

  // Add the web-search tool based on OpenAI documentation
  tools.push({
    type: "web_search_preview",
    search_context_size: "medium", // Available options: high, medium, low
  } as any); // Type assertion to avoid TypeScript errors

  // Add instructions for web search citations to the system message
  systemMessage += "\n\n--- WEB SEARCH CAPABILITY ---\n";
  systemMessage +=
    "You have the ability to search the web for current information when necessary. When citing information from web searches, please:";
  systemMessage +=
    "\n1. Include the source URL as an inline citation (e.g., [source: example.com])";
  systemMessage +=
    "\n2. Only search for factual information that requires up-to-date data";
  systemMessage +=
    "\n3. Be transparent when information comes from web search versus your general knowledge";
  systemMessage += "\n4. Properly attribute quoted content to its source";
}
```

To handle URL citations in the response:

```typescript
// Find web search calls if any
const webSearchCall = data.output?.find(
  (item) => item.type === "web_search_call"
);

// Log web search usage if found
if (webSearchCall) {
  console.log(
    `[DEBUG-WEB-SEARCH] Web search was used in this response. Search ID: ${webSearchCall.id}`
  );
}

// Extract any URL citations from annotations
const annotations = textContent?.annotations || [];

// Process annotations (will be used for future UI enhancements)
const urlCitations = annotations
  .filter((annotation) => annotation.type === "url_citation")
  .map((citation) => ({
    url: citation.url,
    title: citation.title,
    startIndex: citation.start_index,
    endIndex: citation.end_index,
  }));

// Log citations if found
if (urlCitations.length > 0) {
  console.log(
    `[DEBUG-WEB-SEARCH] Found ${urlCitations.length} URL citations in the response`
  );
  urlCitations.forEach((citation, index) => {
    console.log(
      `[DEBUG-WEB-SEARCH] Citation ${index + 1}: ${citation.title} - ${
        citation.url
      }`
    );
  });
}
```

### UI Implementation

In the agent settings form (`src/components/agent/tabs/settings/AgentBasicSettingsForm.tsx`), we added a dropdown to toggle web search capability:

```tsx
<FormField
  control={basicForm.control}
  name="allow_web_search"
  render={({ field }) => (
    <FormItem>
      <div className="flex items-center gap-2">
        <FormLabel className="text-base font-medium text-gray-700">
          Web Search
        </FormLabel>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger type="button">
              <Info className="h-4 w-4 text-gray-500" />
            </TooltipTrigger>
            <TooltipContent className="p-3 max-w-xs bg-slate-800 text-white shadow-lg border border-slate-700 rounded-md">
              <p className="text-sm">
                Web search enables this agent to access current internet
                information beyond its training data.
              </p>
              <div className="mt-2 text-sm">
                <p className="font-medium mb-1">When enabled, the agent can:</p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Find up-to-date facts and news</li>
                  <li>Answer questions about recent events</li>
                  <li>Provide citations to information sources</li>
                </ul>
              </div>
              <p className="mt-2 text-sm font-medium text-yellow-300">
                Note: This feature increases API usage costs.
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <FormControl>
        <Select value={field.value} onValueChange={field.onChange}>
          <SelectTrigger>
            <SelectValue placeholder="Web search setting" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="disabled">Disabled</SelectItem>
            <SelectItem value="enabled">Enabled</SelectItem>
          </SelectContent>
        </Select>
      </FormControl>
      <FormMessage />
    </FormItem>
  )}
/>
```

## Key Implementation Decisions

### 1. Internal vs. External Search Handling

We initially misunderstood how the feature works and implemented a function to handle web search externally. After reviewing the OpenAI documentation, we realized that OpenAI handles the entire search process internally. We removed the external search implementation and simply need to:

1. Enable the tool in the request
2. Extract citations from the response

### 2. Storage as String, Not Boolean

We chose to store the setting as a string (`'enabled'` / `'disabled'`) rather than a boolean to:

- Make the database value more self-documenting
- Allow for potential additional states in the future
- Match other similar settings in our schema

### 3. Debugging Support

Added explicit debug logging to track:

- When the web search feature is enabled for an agent
- When a web search is performed in a conversation
- Search IDs and citation details

## Future Enhancements

- Display URL citations in the UI with proper styling and attribution
- Consider adding UI controls for `search_context_size` to balance cost/quality
- Implement support for geographic search refinement with `user_location`
- Add analytics to track web search usage and costs
- Monitor the cost impact of enabling this feature and potentially add usage limits
