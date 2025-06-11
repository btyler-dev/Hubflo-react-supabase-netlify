import * as React from "npm:react@18.3.1";
import { Resend } from "npm:resend@4.0.0";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.23.0";
import ChatCompletedEmail from "../emails/ChatCompletedEmail.tsx";
import { corsHeaders } from "../_shared/cors.ts";
const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const resendApiKey = Deno.env.get("RESEND_API_KEY") || "";
if (!supabaseUrl || !supabaseServiceRoleKey || !resendApiKey) {
  throw new Error(
    "Missing required environment variables for Supabase or Resend"
  );
}
const resend = new Resend(resendApiKey);
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }
  try {
    // Parse and validate request body
    const requestBody = await req.json();
    if (!requestBody || typeof requestBody !== "object") {
      return new Response(
        JSON.stringify({
          error: "Invalid request body",
        }),
        {
          status: 400,
          headers: corsHeaders,
        }
      );
    }
    const { conversationId } = requestBody;
    if (!conversationId) {
      return new Response(
        JSON.stringify({
          error: "conversationId is required",
        }),
        {
          status: 400,
          headers: corsHeaders,
        }
      );
    }
    // Create a Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
    // Fetch conversation details with agent and organization info
    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select(
        `
      *,
      agent:agents (
        *,
        organization:organizations (
          name,
          website
        )
      ),
      agent_chat_user:agent_chat_users (
        name,
        email,
        phone,
        pre_session_fields
      )
    `
      )
      .eq("id", conversationId)
      .maybeSingle();
    if (conversationError) {
      console.error("Error fetching conversation:", conversationError);
      throw conversationError;
    }
    if (!conversation) {
      console.error("Not found conversation with id:", conversationId);
      return new Response(
        JSON.stringify({
          error: {
            message: "Not found conversation with id:",
            conversationId,
          },
        }),
        {
          status: 404,
          headers: corsHeaders,
        }
      );
    }
    // Validate that conversation has an agent
    if (!conversation.agent) {
      console.error("Conversation has no associated agent:", conversationId);
      return new Response(
        JSON.stringify({
          error: {
            message: "Conversation has no associated agent",
            conversationId,
          },
        }),
        {
          status: 400,
          headers: corsHeaders,
        }
      );
    }
    // Fetch form field values for this conversation
    const { data: formFieldValues, error: formFieldError } = await supabase
      .from("conversation_field_values")
      .select(
        `
        value,
        field:form_fields (
          id,
          title,
          field_type
        )
      `
      )
      .eq("conversation_id", conversationId);
    if (formFieldError) {
      console.error("Error fetching form field values:", formFieldError);
    }
    // Fetch discovered values for this conversation
    const { data: discoveredValues, error: discoveredError } = await supabase
      .from("conversation_discovered_values")
      .select("key_name, value")
      .eq("conversation_id", conversationId);
    if (discoveredError) {
      console.error("Error fetching discovered values:", discoveredError);
    }
    // Resolve pre-session field IDs to their titles if we have pre-session fields
    let resolvedPreSessionFields = {};
    if (conversation.agent_chat_user?.pre_session_fields) {
      const preSessionData = conversation.agent_chat_user.pre_session_fields;
      // Get the field IDs that need to be resolved
      const fieldIds = Object.keys(preSessionData).filter(
        (key) => key !== "_timestamp"
      );
      if (fieldIds.length > 0) {
        // Fetch the form field titles for these IDs
        const { data: formFields, error: formFieldsError } = await supabase
          .from("form_fields")
          .select("id, title")
          .in("id", fieldIds);
        if (!formFieldsError && formFields) {
          // Create a mapping of field ID to title
          const fieldIdToTitle = formFields.reduce((acc, field) => {
            acc[field.id] = field.title;
            return acc;
          }, {});
          // Build the resolved pre-session fields object using titles as keys
          Object.entries(preSessionData).forEach(([fieldId, value]) => {
            if (
              fieldId !== "_timestamp" &&
              value !== null &&
              value !== undefined &&
              value !== ""
            ) {
              const title =
                fieldIdToTitle[fieldId] ||
                fieldId
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase());
              resolvedPreSessionFields[title] = value;
            }
          });
        } else {
          console.error("Error fetching form field titles:", formFieldsError);
          // Fallback: use the original approach with field ID formatting
          Object.entries(preSessionData).forEach(([key, value]) => {
            if (
              key !== "_timestamp" &&
              value !== null &&
              value !== undefined &&
              value !== ""
            ) {
              resolvedPreSessionFields[
                key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
              ] = value;
            }
          });
        }
      }
    }
    // Fetch message count for this conversation
    const { count: messageCount, error: messageCountError } = await supabase
      .from("messages")
      .select("*", {
        count: "exact",
        head: true,
      })
      .eq("conversation_id", conversationId);
    if (messageCountError) {
      console.error("Error fetching message count:", messageCountError);
    }
    // Organize form fields and discovered values into a structured format
    const formattedFieldValues = formFieldValues
      ? formFieldValues.reduce((acc, item) => {
          if (item.field) {
            acc[item.field.id] = {
              title: item.field.title,
              value: item.value,
              type: item.field.field_type,
            };
          }
          return acc;
        }, {})
      : {};
    const formattedDiscoveredValues = discoveredValues
      ? discoveredValues.reduce((acc, item) => {
          acc[item.key_name] = {
            title: item.key_name,
            value: item.value,
            type: "discovered",
          };
          return acc;
        }, {})
      : {};
    // Send email notification if agent has notification email configured
    if (conversation.agent.notification_email) {
      const html = await renderAsync(
        React.createElement(ChatCompletedEmail, {
          agentName:
            conversation.agent.agent_name ||
            conversation.agent.title ||
            "Unknown Agent",
          clientName: conversation.agent_chat_user?.name || "Anonymous",
          clientEmail: conversation.agent_chat_user?.email || "Not provided",
          clientPhone: conversation.agent_chat_user?.phone || null,
          summary: conversation.summary || "No summary available",
          conversationId: conversation.id,
          organizationName:
            conversation.agent.organization?.name || "Unknown Organization",
          dashboardUrl:
            conversation.agent.organization?.website ||
            "https://app.hubflo.app",
          formFieldValues: formattedFieldValues,
          discoveredValues: formattedDiscoveredValues,
          preSessionFields: resolvedPreSessionFields,
          conversationAnalytics: {
            priority: conversation.priority,
            sentiment: conversation.sentiment,
            intent: conversation.intent,
            next_step: conversation.next_step,
            status: conversation.status,
            user_type: conversation.user_type,
            estimated_time_saved: conversation.estimated_time_saved,
            tags: conversation.tags,
          },
          messageCount: messageCount || 0,
          completedAt: conversation.updated_at,
        })
      );
      const { error } = await resend.emails.send({
        from: `${conversation.agent.agent_name || conversation.agent.title || "Agent"} (Hubflo Agents) <notifications@agents.hubflo-app.com>`,
        to: conversation.agent.notification_email,
        subject: `📥 New conversation completed - w/ ${conversation.agent_chat_user?.name || "Anonymous"} (${conversation.agent.agent_name || conversation.agent.title || "Agent"})`,
        html,
      });
      console.log(
        `POST CHAT COMPLETION: Sent an email sucessfully to email: ${conversation.agent.notification_email} for chat completion`
      );
      if (error) {
        throw error;
      }
    }
    // Send webhook notification if agent has webhook URL configured
    if (conversation.agent.notification_webhook_url) {
      const webhookData = {
        event: "chat.completed",
        conversation: {
          id: conversation.id,
          summary: conversation.summary || null,
          completed_at: conversation.updated_at,
          created_at: conversation.created_at,
          message_count: messageCount || 0,
          priority: conversation.priority || null,
          sentiment: conversation.sentiment || null,
          intent: conversation.intent || null,
          next_step: conversation.next_step || null,
          status: conversation.status || null,
          user_type: conversation.user_type || null,
          estimated_time_saved: conversation.estimated_time_saved || null,
          tags: conversation.tags || [],
        },
        agent: {
          id: conversation.agent.id,
          name:
            conversation.agent.agent_name ||
            conversation.agent.title ||
            "Unknown Agent",
        },
        client: {
          name: conversation.agent_chat_user?.name || "Anonymous",
          email: conversation.agent_chat_user?.email || "Not provided",
          phone: conversation.agent_chat_user?.phone || null,
          pre_session_fields:
            conversation.agent_chat_user?.pre_session_fields || {},
        },
        organization: {
          name: conversation.agent.organization?.name || "Unknown Organization",
        },
        form_fields: formattedFieldValues,
        discovered_values: formattedDiscoveredValues,
      };
      try {
        await fetch(conversation.agent.notification_webhook_url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(webhookData),
        });
      } catch (err) {
        console.error("Error sending webhook:", err);
        throw err;
      }
      console.log(
        `POST CHAT COMPLETION: Sent an webhook event sucessfully to url: ${conversation.agent.notification_webhook_url} for chat completion`
      );
    }
  } catch (error) {
    console.log(error);
    // Normalize error.code to prevent undefined status codes
    const errorCode = error.code || 500;
    return new Response(
      JSON.stringify({
        error: {
          http_code: errorCode,
          message: error.message,
        },
      }),
      {
        status: errorCode,
        headers: corsHeaders,
      }
    );
  }
  return new Response(JSON.stringify({}), {
    status: 200,
    headers: corsHeaders,
  });
});
