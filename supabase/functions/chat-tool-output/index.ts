import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

/* ─────────────── CORS (matches other edge functions) ────────────── */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};
/* ------------------------------------------------------------------ */

serve(async (req) => {
  /* pre-flight */
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    /* ---------- 1. read & validate body ---------- */
    const { tool_call_id, response_id, slotInfo } = await req.json();

    if (!tool_call_id || !response_id) {
      return new Response(
        JSON.stringify({ error: "tool_call_id and response_id are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    /* ---------- 2. build payload exactly as docs describe ---------- */
    const payload = {
      tool_outputs: [
        {
          tool_call_id,
          output: JSON.stringify(slotInfo ?? { status: "confirmed" }),
        },
      ],
    };

    /* ---------- 3. POST to Responses API ---------- */
    const apiKey = Deno.env.get("OPENAI_API_KEY");
    const url = `https://api.openai.com/v1/responses/${response_id}/tool_outputs`;

    const openaiRes = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const body = await openaiRes.text();
    console.log("[CALENDLY-RELAY] status:", openaiRes.status, "body:", body);

    /* ---------- 4. relay result ---------- */
    return new Response(body, {
      status: openaiRes.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return errorResponse({
      fileName: "chat-tool-output/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
