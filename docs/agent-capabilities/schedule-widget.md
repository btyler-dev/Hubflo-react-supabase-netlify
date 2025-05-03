# Scheduling Widget for AI Responses

This document explains how to include scheduling widgets (such as Calendly) in AI agent responses.

## Simple Usage

There are two ways to add a Calendly scheduling widget to your AI response:

### 1. URL as an attribute (Recommended)

```
<scheduling-widget url="https://calendly.com/your-username/your-event"></scheduling-widget>
```

### 2. URL directly inside the tag

```
<scheduling-widget>https://calendly.com/your-username/your-event</scheduling-widget>
```

Both formats will display a Calendly widget below the chat message, allowing users to schedule meetings directly within the chat interface.

## Parameters (Attribute Format Only)

When using the attribute format, the scheduling widget supports the following parameters:

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| url | Yes | - | The Calendly URL to your event |
| height | No | 700 | Height of the widget in pixels |

## Example with Custom Height

You can customize the height of the widget (attribute format only):

```
<scheduling-widget url="https://calendly.com/your-username/30min" height="600"></scheduling-widget>
```

## Security

For security reasons, only URLs from `calendly.com` domain are allowed. Attempts to use other domains will be ignored.

## Implementation Notes

- The widget will appear below the chat message
- A loading spinner will be displayed while the Calendly widget loads
- The widget will be responsive with a minimum width of 320px 