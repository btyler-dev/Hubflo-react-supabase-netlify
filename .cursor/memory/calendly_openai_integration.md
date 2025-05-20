# Calendly Integration with OpenAI Tools API

**Created:** 2023-06-15
**Last Updated:** 2023-06-15

## Overview

This document details the implementation of the Calendly scheduling integration with OpenAI's Responses API. The solution enables a seamless handshake between Calendly booking events and OpenAI's tool output system, allowing conversations to continue naturally after a user books a meeting slot.

## Problem Statement

When implementing scheduling functionality in our AI chat, we needed to solve a critical user experience issue: after a user books a Calendly slot, the AI needs to be informed about the successful booking to continue the conversation appropriately. Without this handshake, users would see errors like "No tool output found" and the conversation would stall.

## Architecture & Data Flow

The integration follows this sequence:

1. **Trigger**: AI suggests booking via a function call (`Trigger_calendly`)
2. **Metadata Capture**: Backend captures necessary OpenAI identifiers (response_id, tool_call_id)
3. **Frontend Display**: Frontend shows Calendly button/widget with attached metadata
4. **Booking Completion**: User books a slot in Calendly
5. **Relay**: Frontend captures booking event and relays details to a dedicated edge function
6. **Handshake**: Edge function forwards data to OpenAI's tool output endpoint
7. **Continuation**: AI receives booking confirmation and continues conversation

## Implementation Details

### 1. Backend - chat-with-agent/index.ts

The backend handles capturing tool call IDs and passing them to the frontend:

```typescript
// Key variables declared at wider scope
let calendlyInfo: {
  tool_call_id: string;
  response_id: string;
  button_text: string;
} | null = null;

// Process function calls including Calendly
for (const call of allFunctionCalls) {
  if (call.name === "Trigger_calendly") {
    const callId = call.id || call.call_id;
    const buttonText = args.button_text || "Schedule a meeting";

    // Store metadata that will be passed to frontend
    calendlyInfo = {
      tool_call_id: callId,
      response_id: data.id,
      button_text: buttonText,
    };

    // Add Calendly widget tag to response
    finalResponseContent += `\n\n<scheduling-widget>${buttonText}</scheduling-widget>`;
  }
}

// Return data to frontend including Calendly metadata
const responsePayload = {
  response: finalResponseContent,
  conversation_id: conversationId,
  responseId,
  calendly: calendlyInfo, // Will be null or the real object
  usage,
  conversationState: "open",
};
```

### 2. Frontend - ChatContext.tsx

The ChatContext component stores the Calendly metadata:

```typescript
// In ChatProvider
const [calendlyMeta, setCalendlyMeta] = useState(null);

// In success handler of sendMessage
onSuccess: async (data) => {
  // Store Calendly metadata from the response
  console.log("[CAL-DBG] backend calendly field →", data.calendly);
  setCalendlyMeta(data.calendly ?? null);

  // Rest of assistant message handling...
};
```

### 3. Frontend - SchedulingWidget.tsx

The widget handles the Calendly event and processes booking completion:

```typescript
// Process a completed booking
const processBookingCompletion = async (eventData: CalendlyEventData) => {
  try {
    // Set booking complete state
    setBookingComplete(true);

    // Extract booking data
    const eventUri = eventData.event.uri;
    const inviteeUri = eventData.invitee.uri;

    // Two-path approach for robustness:
    if (!calendlyMeta?.tool_call_id || !calendlyMeta?.response_id) {
      // FALLBACK: Continue manually if metadata missing
      handleSendMessage(
        "I've completed my booking. The confirmation details have been sent to my email."
      );
      return;
    }

    // PRIMARY PATH: Relay to OpenAI
    const { data, error } = await supabase.functions.invoke(
      "chat-tool-output",
      {
        body: {
          tool_call_id: calendlyMeta.tool_call_id,
          response_id: calendlyMeta.response_id,
          slotInfo: {
            status: "confirmed",
            event_uri: eventUri,
            invitee_uri: inviteeUri,
            start: eventData.event.start_time,
            end: eventData.event.end_time,
          },
        },
      }
    );

    // Reset state to allow continued conversation
    setCalendlyMeta(null);
  } catch (err) {
    // Error handling with manual recovery
  }
};
```

### 4. Backend - chat-tool-output/index.ts

The relay function forwards booking data to OpenAI:

```typescript
// Extract data from request
const { tool_call_id, response_id, slotInfo } = await req.json();

// Build payload for OpenAI
const payload = {
  tool_outputs: [
    {
      tool_call_id,
      output: JSON.stringify(slotInfo ?? { status: "confirmed" }),
    },
  ],
};

// Post to OpenAI Responses API
const openaiRes = await fetch(
  `https://api.openai.com/v1/responses/${response_id}/tool_outputs`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  }
);
```

## Key Decision Points

- **Two-Path Strategy**: Implemented a robust dual-path approach:
  - Primary: Use OpenAI tool outputs relay when metadata is available
  - Fallback: Manual conversation continuation when metadata is missing
- **State Management**: Storing Calendly metadata in React state rather than localStorage to avoid persistence issues across sessions.

- **Early Exit Guard**: Added explicit checks for required IDs before attempting relay to prevent unnecessary API calls.

- **Fail-Safe User Experience**: Even if technical relay fails, the user's booking is acknowledged and conversation continues.

- **Dedicated Edge Function**: Created a separate chat-tool-output function to handle the OpenAI tool outputs API interaction, keeping the concerns separated.

## Potential Issues & Mitigations

1. **Race Conditions**: The Calendly event might fire before React state is updated

   - Mitigation: Manual fallback message ensures conversation continuation

2. **API Evolution**: OpenAI's Responses API format may change

   - Mitigation: Isolated the payload construction in a dedicated edge function

3. **Multi-Step Flows**: Complex booking flows might result in multiple Calendly events
   - Mitigation: State management ensures only one booking is processed

## Future Improvements

1. Consider storing Calendly metadata in localStorage for additional resilience
2. Add unit tests to verify handling of various Calendly event scenarios
3. Explore using OpenAI's function calling capabilities for more sophisticated booking experiences
4. Implement error analytics to monitor relay failures

## Related Code Files

- `supabase/functions/chat-with-agent/index.ts`
- `supabase/functions/chat-tool-output/index.ts`
- `src/contexts/ChatContext.tsx`
- `src/components/agent/chat/content/SchedulingWidget.tsx`
