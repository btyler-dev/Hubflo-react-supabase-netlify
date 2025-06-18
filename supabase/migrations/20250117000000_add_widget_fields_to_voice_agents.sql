-- Add widget-related fields to voice_agents table for HTML widget sharing
ALTER TABLE "public"."voice_agents" 
  ADD COLUMN "widget_jwt_token" text,
  ADD COLUMN "widget_published" boolean DEFAULT false NOT NULL;

-- Add index for widget queries
CREATE INDEX IF NOT EXISTS "voice_agents_widget_published_idx" ON "public"."voice_agents"("widget_published");

-- Add comments for documentation
COMMENT ON COLUMN "public"."voice_agents"."widget_jwt_token" IS 'JWT token for HTML widget authentication with Vapi';
COMMENT ON COLUMN "public"."voice_agents"."widget_published" IS 'Whether the widget has been published and is available for embedding'; 