-- Migration to fix template behavior duplication by updating RLS policy

-- Drop the existing read policy for behaviors
DROP POLICY IF EXISTS "read_rules" ON "public"."behaviors";

-- Create a new read policy that allows:
-- 1. Reading behaviors from your own organization
-- 2. Reading behaviors from template agents (is_template = true)
CREATE POLICY "read_rules" ON "public"."behaviors" FOR SELECT USING (
  -- Allow access to behaviors from your organization
  ("organization_id" IN ( 
    SELECT "profiles"."organization_id"
    FROM "public"."profiles"
    WHERE ("profiles"."id" = "auth"."uid"())
  ))
  OR
  -- Allow access to behaviors from template agents
  ("agent_id" IN (
    SELECT "agents"."id"
    FROM "public"."agents"
    WHERE "agents"."is_template" = true
  ))
); 