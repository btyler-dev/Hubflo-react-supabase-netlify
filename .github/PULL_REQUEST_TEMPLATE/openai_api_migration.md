# OpenAI Responses API Migration

## Description

This PR migrates code from the older OpenAI Chat Completions API to the newer Responses API.

## Changes

- [ ] Updated API endpoint from `/v1/chat/completions` to `/v1/responses`
- [ ] Reformatted request body according to Responses API standard
- [ ] Updated response parsing to extract content from the new format
- [ ] Updated function calling implementation (if applicable)
- [ ] Added comprehensive error handling
- [ ] Updated any related tests

## Checklist

- [ ] Used standardized utility functions from `src/utils/openai.ts`
- [ ] Request format uses `input` array instead of `messages`
- [ ] System instructions use the `developer` role instead of `system`
- [ ] User/Assistant messages follow the correct format
- [ ] Response parsing correctly extracts content from `output[].content[]`
- [ ] Function calls are correctly formatted and processed
- [ ] Error handling follows best practices
- [ ] Documentation is updated

## Migration Details

| File Changed | Line Numbers | Description       |
| ------------ | ------------ | ----------------- |
| example.ts   | 10-50        | Updated API calls |

## Testing

- [ ] Tested with simple prompts
- [ ] Tested with complex system messages
- [ ] Tested error handling
- [ ] Tested function calling (if applicable)
- [ ] Tested with streaming (if applicable)

## Dependencies

- [ ] Added required dependencies
- [ ] Updated package versions if necessary

## Related

- Implements cursor rule: `.cursor/rules/1001_openai_responses_api.mdc`
