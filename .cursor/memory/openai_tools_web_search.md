# OpenAI Responses API – Web Search Tool Integration

**Created:** 2024-06-14
**Last Updated:** 2024-06-14
**Updated:** 2024-06-14 (aligned with latest OpenAI documentation)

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

## Implementation Hooks in Our Codebase

- Edge function must handle the web search tool and citations when enabled on an agent
- `agent.allow_web_search` controls whether this capability is activated
- UI should be updated to properly display inline citations from web search results

## Future Enhancements

- Expand UI to show sources with proper attribution
- Add geographic search refinement through user location
- Consider context size options based on agent needs and cost considerations
