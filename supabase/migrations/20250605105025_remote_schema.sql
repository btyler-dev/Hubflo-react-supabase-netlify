

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE EXTENSION IF NOT EXISTS "pg_cron" WITH SCHEMA "pg_catalog";






CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgsodium" WITH SCHEMA "pgsodium";






COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgjwt" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "vector" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "wrappers" WITH SCHEMA "public";






CREATE TYPE "public"."message_sender_type" AS ENUM (
    'ai',
    'user',
    'agent_chat_user'
);


ALTER TYPE "public"."message_sender_type" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_org_on_user_creation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$DECLARE
  org_name text := 'Firstname Corp';
  new_org_id uuid;
BEGIN
  -- Create the organization
  INSERT INTO public.organizations (name) VALUES (org_name) RETURNING id INTO new_org_id;

  -- Link the organization to the user's profile
  UPDATE public.profiles SET organization_id = new_org_id WHERE id = NEW.id;

  RETURN NEW;

EXCEPTION 
    WHEN OTHERS THEN
      DELETE FROM public.profiles WHERE id = NEW.id;
      -- Include the specific error in the message
      RAISE EXCEPTION 'Failed to create organization: % - %', SQLERRM, SQLSTATE;
END;$$;


ALTER FUNCTION "public"."create_org_on_user_creation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_organization"("org_name" "text", "user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  new_organization_id UUID;
BEGIN
  -- Create the organization with proper onboarding initialization
  INSERT INTO public.organizations (
    name,
    onboarding_meta
  )
  VALUES (
    org_name,
    jsonb_build_object(
      'completed', false,
      'current_step', 1,
      'completed_steps', '[]'::jsonb,
      'started_at', NOW()::text
    )
  )
  RETURNING id INTO new_organization_id;
  
  -- Link the organization to the user's profile
  UPDATE public.profiles
  SET organization_id = new_organization_id
  WHERE id = user_id;
END;
$$;


ALTER FUNCTION "public"."create_organization"("org_name" "text", "user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_conversation_discovered_values"("conv_id" "uuid") RETURNS TABLE("id" "uuid", "conversation_id" "uuid", "key_name" "text", "value" "text", "created_at" timestamp with time zone, "updated_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cdv.id,
    cdv.conversation_id,
    cdv.key_name,
    cdv.value,
    cdv.created_at,
    cdv.updated_at
  FROM conversation_discovered_values cdv
  WHERE cdv.conversation_id = conv_id
  ORDER BY cdv.created_at ASC;
END;
$$;


ALTER FUNCTION "public"."get_conversation_discovered_values"("conv_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_discovered_values"("conv_id" "uuid") RETURNS TABLE("id" "uuid", "conversation_id" "uuid", "key_name" "text", "value" "text", "created_at" timestamp with time zone, "updated_at" timestamp with time zone)
    LANGUAGE "sql" SECURITY DEFINER
    AS $$
  SELECT 
    cdv.id,
    cdv.conversation_id,
    cdv.key_name,
    cdv.value,
    cdv.created_at,
    cdv.updated_at
  FROM conversation_discovered_values cdv
  WHERE cdv.conversation_id = conv_id
  ORDER BY cdv.created_at ASC;
$$;


ALTER FUNCTION "public"."get_discovered_values"("conv_id" "uuid") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."organizations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "logo_url" "text",
    "brand_color" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "business_overview" "text",
    "services_overview" "text",
    "contact_info" "jsonb" DEFAULT '{}'::"jsonb",
    "website" "text",
    "banner_url" "text",
    "general_instructions" "text",
    "general_restrictions" "text",
    "website_content" "text",
    "is_super_admin" boolean DEFAULT false,
    "legal_disclaimer" "text",
    "tone_of_voice" "text" DEFAULT 'Professional'::"text",
    "tone_of_voice_description" "text",
    "response_length" "text" DEFAULT 'Balanced'::"text",
    "response_length_description" "text",
    "stripe_customer_id" character varying(255),
    "stripe_subscription_id" character varying(255),
    "subscription_status" character varying(50),
    "current_period_end" timestamp with time zone,
    "plan_id" "uuid",
    "active_agents_count" integer DEFAULT 0,
    "conversations_this_month" integer DEFAULT 0,
    "conversations_reset_date" timestamp with time zone,
    "knowledge_items_count" integer DEFAULT 0,
    "files_count" integer DEFAULT 0,
    "storage_usage_mb" double precision,
    "chat_background" "text" DEFAULT 'Default - Linear Background'::"text",
    "display_hubflo_branding" boolean DEFAULT true,
    "industry_id" "uuid",
    "company_size" "text",
    "referral_source" "text",
    "onboarding_profile" "jsonb",
    "onboarding_meta" "jsonb" DEFAULT '{"completed": false, "current_step": 1, "completed_steps": []}'::"jsonb",
    "country" "text"
);


ALTER TABLE "public"."organizations" OWNER TO "postgres";


COMMENT ON COLUMN "public"."organizations"."chat_background" IS 'Selected background image or style for the chat interface';



COMMENT ON COLUMN "public"."organizations"."display_hubflo_branding" IS 'Controls visibility of Hubflo branding in chat interfaces. If false, branding will be hidden.';



COMMENT ON COLUMN "public"."organizations"."industry_id" IS 'The primary industry this organization operates in';



COMMENT ON COLUMN "public"."organizations"."company_size" IS 'Size of the company: just_me, 2_people, 3_5, 6_10, 10_plus, 50_plus';



COMMENT ON COLUMN "public"."organizations"."referral_source" IS 'How the user heard about us: google, linkedin, instagram, facebook, referral, other';



COMMENT ON COLUMN "public"."organizations"."onboarding_profile" IS 'User responses from onboarding flow including business context and lead generation info';



COMMENT ON COLUMN "public"."organizations"."onboarding_meta" IS 'Onboarding flow state and progress tracking';



COMMENT ON COLUMN "public"."organizations"."country" IS 'Optional country field for organization location';



CREATE OR REPLACE FUNCTION "public"."get_organization_by_id"("org_id" "uuid") RETURNS SETOF "public"."organizations"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT * FROM organizations WHERE id = org_id;
$$;


ALTER FUNCTION "public"."get_organization_by_id"("org_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."knowledge_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "type" "text" NOT NULL,
    "content" "text",
    "file_path" "text",
    "file_name" "text",
    "file_type" "text",
    "file_size" integer,
    "url" "text",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "is_active" boolean DEFAULT true,
    "ai_processed" boolean DEFAULT false,
    "ai_file_id" "text",
    "agent_id" "uuid",
    "crawl_id" "text",
    "crawl_status" "text" DEFAULT 'pending'::"text",
    "vector_store_id" "text",
    "vector_store_status" "text",
    "ai_processing_error" "text",
    CONSTRAINT "knowledge_items_vector_store_status_check" CHECK (("vector_store_status" = ANY (ARRAY['pending'::"text", 'processing'::"text", 'completed'::"text", 'failed'::"text"])))
);


ALTER TABLE "public"."knowledge_items" OWNER TO "postgres";


COMMENT ON COLUMN "public"."knowledge_items"."vector_store_id" IS 'The OpenAI vector store ID where the file was attached';



COMMENT ON COLUMN "public"."knowledge_items"."vector_store_status" IS 'Status of vector store attachment: pending, processing, completed, failed';



COMMENT ON COLUMN "public"."knowledge_items"."ai_processing_error" IS 'Any errors encountered during AI processing for debugging';



CREATE OR REPLACE FUNCTION "public"."get_public_knowledge"("org_id" "uuid") RETURNS SETOF "public"."knowledge_items"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT * FROM knowledge_items 
  WHERE organization_id = org_id 
  AND is_active = true;
$$;


ALTER FUNCTION "public"."get_public_knowledge"("org_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."behaviors" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "description" "text" NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "agent_id" "uuid" NOT NULL,
    "comment" "text",
    "is_active" boolean DEFAULT true
);


ALTER TABLE "public"."behaviors" OWNER TO "postgres";


COMMENT ON TABLE "public"."behaviors" IS 'Custom behaviors configured for specific agents';



COMMENT ON COLUMN "public"."behaviors"."comment" IS 'Internal notes about this agent behavior';



COMMENT ON COLUMN "public"."behaviors"."is_active" IS 'Whether this behavior is active and should be used by the agent';



CREATE OR REPLACE FUNCTION "public"."get_public_rules"("org_id" "uuid") RETURNS SETOF "public"."behaviors"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT * FROM rules WHERE organization_id = org_id;
$$;


ALTER FUNCTION "public"."get_public_rules"("org_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_discovered_value_updated"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_discovered_value_updated"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."increment_org_usage"("org_id" "uuid", "inc_files" integer, "inc_storage" double precision) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $_$
BEGIN
  EXECUTE format(
    'UPDATE organizations SET files_count = COALESCE(files_count, 0) + $1, storage_usage_mb = COALESCE(storage_usage_mb, 0) + $2 WHERE id = $3'
  ) USING inc_files, inc_storage, org_id;
END;
$_$;


ALTER FUNCTION "public"."increment_org_usage"("org_id" "uuid", "inc_files" integer, "inc_storage" double precision) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."increment_organization_counter"("org_id" "uuid", "counter_name" "text", "increment_by" integer) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $_$
BEGIN
  EXECUTE format(
    'UPDATE organizations SET %I = COALESCE(%I, 0) + $1 WHERE id = $2',
    counter_name, counter_name
  ) USING increment_by, org_id;
END;
$_$;


ALTER FUNCTION "public"."increment_organization_counter"("org_id" "uuid", "counter_name" "text", "increment_by" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_super_admin"() RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM profiles p
    JOIN organizations o ON p.organization_id = o.id
    WHERE p.id = auth.uid() 
      AND o.is_super_admin = true
  );
END;
$$;


ALTER FUNCTION "public"."is_super_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."match_documents"("query_embedding" "extensions"."vector", "match_threshold" double precision DEFAULT 0.7, "match_count" integer DEFAULT 5, "organization_filter" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("id" "uuid", "content" "text", "document_type" "text", "source" "text", "organization_id" "uuid", "similarity" double precision)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  RETURN QUERY
  SELECT
    e.id,
    e.content,
    e.document_type,
    e.source,
    e.organization_id,
    1 - (e.embedding <=> query_embedding) AS similarity
  FROM
    embeddings e
  WHERE
    -- Apply organization filter if provided
    (organization_filter IS NULL OR e.organization_id = organization_filter)
    -- Use the cosine distance operator <=> for similarity
    AND (1 - (e.embedding <=> query_embedding)) > match_threshold
  ORDER BY
    -- Sort by similarity score in descending order
    e.embedding <=> query_embedding
  LIMIT
    match_count;
END;
$$;


ALTER FUNCTION "public"."match_documents"("query_embedding" "extensions"."vector", "match_threshold" double precision, "match_count" integer, "organization_filter" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reset_monthly_conversations"() RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    UPDATE organizations
    SET conversations_this_month = 0,
        conversations_reset_date = timezone('utc'::text, now())
    WHERE conversations_reset_date < date_trunc('month', timezone('utc'::text, now()));
END;
$$;


ALTER FUNCTION "public"."reset_monthly_conversations"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_subscription_status"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    -- Update the updated_at timestamp
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_subscription_status"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_template_category_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_template_category_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."user_belongs_to_organization"("org_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND organization_id = org_id
  );
END;
$$;


ALTER FUNCTION "public"."user_belongs_to_organization"("org_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."agent_chat_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "agent_id" "uuid" NOT NULL,
    "session_id" "text" NOT NULL,
    "user_id" "uuid",
    "started_at" timestamp with time zone DEFAULT "now"(),
    "last_message_at" timestamp with time zone DEFAULT "now"(),
    "message_count" integer DEFAULT 0
);


ALTER TABLE "public"."agent_chat_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."agent_chat_users" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text",
    "email" "text",
    "is_anonymous" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "phone" "text",
    "pre_session_fields" "jsonb" DEFAULT '{}'::"jsonb",
    "created_by_email" "text",
    "organization_id" "uuid"
);


ALTER TABLE "public"."agent_chat_users" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."agent_usage_stats" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "agent_id" "uuid" NOT NULL,
    "date" "date" NOT NULL,
    "conversations_count" integer DEFAULT 0,
    "messages_count" integer DEFAULT 0,
    "tokens_used" integer DEFAULT 0
);


ALTER TABLE "public"."agent_usage_stats" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."agents" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "organization_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "instructions" "text",
    "contact_info" "jsonb" DEFAULT '{}'::"jsonb",
    "notification_email" "text",
    "is_active" boolean DEFAULT true,
    "public_id" "uuid" DEFAULT "gen_random_uuid"(),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "welcome_message" "text",
    "agent_name" "text",
    "avatar_url" "text",
    "conversation_starters" "text"[],
    "is_template" boolean DEFAULT false,
    "category" "text",
    "thank_you_message" "text",
    "restrictions" "text",
    "banner" "text",
    "is_public" boolean DEFAULT false,
    "goal" "text" DEFAULT 'support'::"text",
    "fts" "tsvector" GENERATED ALWAYS AS ("to_tsvector"('"english"'::"regconfig", ((((COALESCE("title", ''::"text") || ' '::"text") || COALESCE("category", ''::"text")) || ' '::"text") || COALESCE("description", ''::"text")))) STORED,
    "notification_webhook_url" "text",
    "persona_id" "uuid",
    "ai_creation_prompt" "text",
    "skills_scheduling" "jsonb",
    "splash_page_title" "text" DEFAULT 'Hi there'::"text",
    "splash_page_subtitle" "text" DEFAULT 'We just need a few details from you before we start our conversation.'::"text",
    "start_button_text" "text" DEFAULT 'Start'::"text",
    "allow_web_search" "jsonb",
    "allow_file_search" "jsonb" DEFAULT '{"enabled": false}'::"jsonb",
    "industry_id" "uuid",
    "hidden_template_instructions" "text",
    "template_source_id" "uuid",
    "ai_temperature" numeric(3,2) DEFAULT 0.15,
    CONSTRAINT "agents_ai_temperature_check" CHECK ((("ai_temperature" >= (0)::numeric) AND ("ai_temperature" <= (2)::numeric)))
);


ALTER TABLE "public"."agents" OWNER TO "postgres";


COMMENT ON COLUMN "public"."agents"."goal" IS 'The primary purpose of the agent: form, outcome, or support';



COMMENT ON COLUMN "public"."agents"."notification_webhook_url" IS 'Webhook URL for sending notifications when a chat is completed';



COMMENT ON COLUMN "public"."agents"."persona_id" IS 'Reference to the persona used by this agent';



COMMENT ON COLUMN "public"."agents"."ai_creation_prompt" IS 'Stores the prompt used for AI agent creation or configuration';



COMMENT ON COLUMN "public"."agents"."skills_scheduling" IS 'Stores configuration for scheduling skill including enabled status, scheduling link, and customization options';



COMMENT ON COLUMN "public"."agents"."splash_page_title" IS 'Custom title for the agent splash page';



COMMENT ON COLUMN "public"."agents"."splash_page_subtitle" IS 'Custom subtitle for the agent splash page';



COMMENT ON COLUMN "public"."agents"."start_button_text" IS 'Custom text for the start button on the splash page';



COMMENT ON COLUMN "public"."agents"."allow_file_search" IS 'File search skill configuration. JSON object with enabled boolean and other settings';



COMMENT ON COLUMN "public"."agents"."industry_id" IS 'Links agent to a specific industry, used for template categorization';



COMMENT ON COLUMN "public"."agents"."hidden_template_instructions" IS 'Template instructions hidden from users, only used by system';



COMMENT ON COLUMN "public"."agents"."template_source_id" IS 'References the original template agent this was created from';



CREATE TABLE IF NOT EXISTS "public"."conversation_discovered_values" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "conversation_id" "uuid" NOT NULL,
    "key_name" "text" NOT NULL,
    "value" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."conversation_discovered_values" OWNER TO "postgres";


COMMENT ON TABLE "public"."conversation_discovered_values" IS 'Stores additional information discovered during conversations';



COMMENT ON COLUMN "public"."conversation_discovered_values"."conversation_id" IS 'The conversation this discovered value belongs to';



COMMENT ON COLUMN "public"."conversation_discovered_values"."key_name" IS 'The name/type of the discovered value';



COMMENT ON COLUMN "public"."conversation_discovered_values"."value" IS 'The actual discovered value';



CREATE TABLE IF NOT EXISTS "public"."conversation_field_values" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "conversation_id" "uuid",
    "field_id" "uuid",
    "value" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."conversation_field_values" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."conversations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "agent_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "agent_chat_user_id" "uuid",
    "state" "text" DEFAULT 'open'::"text" NOT NULL,
    "summary" "text",
    "event_scheduled" boolean DEFAULT false,
    "priority" "text",
    "next_step" "text",
    "intent" "text",
    "tags" "text"[],
    "sentiment" "text",
    "user_type" "text",
    "estimated_time_saved" integer,
    "extracted_fields_status" "text",
    "extracted_information_status" "text",
    "status" "text" DEFAULT 'open'::"text",
    CONSTRAINT "conversations_estimated_time_saved_check" CHECK (((("estimated_time_saved" >= 0) AND ("estimated_time_saved" <= 1440)) OR ("estimated_time_saved" IS NULL))),
    CONSTRAINT "conversations_extracted_fields_status_check" CHECK ((("extracted_fields_status" = ANY (ARRAY['success'::"text", 'fail'::"text"])) OR ("extracted_fields_status" IS NULL))),
    CONSTRAINT "conversations_extracted_information_status_check" CHECK ((("extracted_information_status" = ANY (ARRAY['success'::"text", 'fail'::"text"])) OR ("extracted_information_status" IS NULL))),
    CONSTRAINT "conversations_priority_check" CHECK ((("priority" = ANY (ARRAY['low'::"text", 'medium'::"text", 'high'::"text", 'urgent'::"text"])) OR ("priority" IS NULL))),
    CONSTRAINT "conversations_sentiment_check" CHECK ((("sentiment" = ANY (ARRAY['positive'::"text", 'neutral'::"text", 'negative'::"text", 'unknown'::"text"])) OR ("sentiment" IS NULL))),
    CONSTRAINT "conversations_status_check" CHECK (("status" = ANY (ARRAY['open'::"text", 'action_required'::"text", 'in_progress'::"text", 'closed'::"text", 'archived'::"text"]))),
    CONSTRAINT "conversations_user_type_check" CHECK ((("user_type" = ANY (ARRAY['lead'::"text", 'client'::"text", 'unknown'::"text"])) OR ("user_type" IS NULL)))
);


ALTER TABLE "public"."conversations" OWNER TO "postgres";


COMMENT ON COLUMN "public"."conversations"."event_scheduled" IS 'Indicates whether a calendar event has been scheduled from this conversation';



CREATE TABLE IF NOT EXISTS "public"."embeddings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "content" "text" NOT NULL,
    "document_type" "text",
    "source" "text",
    "embedding" "extensions"."vector"(1536)
);


ALTER TABLE "public"."embeddings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."form_fields" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "agent_id" "uuid",
    "title" "text" NOT NULL,
    "is_required" boolean DEFAULT false,
    "position" integer,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "instructions" "text",
    "field_type" "text" DEFAULT 'in_conversation'::"text" NOT NULL,
    "answer_type" "text" DEFAULT 'text'::"text" NOT NULL,
    "options" "text"[],
    CONSTRAINT "form_fields_field_type_check" CHECK (("field_type" = ANY (ARRAY['in_conversation'::"text", 'post_conversation'::"text", 'pre-session'::"text"])))
);


ALTER TABLE "public"."form_fields" OWNER TO "postgres";


COMMENT ON COLUMN "public"."form_fields"."field_type" IS 'Field type can be: in_conversation, post_conversation, pre-session';



CREATE TABLE IF NOT EXISTS "public"."industries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "emoji" character varying(10)
);


ALTER TABLE "public"."industries" OWNER TO "postgres";


COMMENT ON TABLE "public"."industries" IS 'Renamed from template_categories - represents business industries for templates and organizations';



CREATE TABLE IF NOT EXISTS "public"."messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "conversation_id" "uuid" NOT NULL,
    "content" "text" NOT NULL,
    "openai_message_id" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "sender_id" "text",
    "metadata" "jsonb",
    "sender_type" "public"."message_sender_type"
);

ALTER TABLE ONLY "public"."messages" REPLICA IDENTITY FULL;


ALTER TABLE "public"."messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."personas" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "avatar_image_url" "text",
    "avatar_name" "text",
    "internal_description" "text",
    "type" "text",
    "catch_phrase" "text",
    "client_facing_description" "text",
    "organization_id" "uuid",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."personas" OWNER TO "postgres";


COMMENT ON TABLE "public"."personas" IS 'Stores persona definitions for agents';



COMMENT ON COLUMN "public"."personas"."avatar_image_url" IS 'URL for the persona''s avatar image';



COMMENT ON COLUMN "public"."personas"."avatar_name" IS 'Display name for the persona';



COMMENT ON COLUMN "public"."personas"."internal_description" IS 'Internal notes or description for the persona';



COMMENT ON COLUMN "public"."personas"."type" IS 'Categorization type for the persona';



COMMENT ON COLUMN "public"."personas"."catch_phrase" IS 'A short, memorable phrase associated with the persona';



COMMENT ON COLUMN "public"."personas"."client_facing_description" IS 'Description shown to end-users interacting with the agent using this persona';



COMMENT ON COLUMN "public"."personas"."organization_id" IS 'Links the persona to an organization';



COMMENT ON COLUMN "public"."personas"."created_by" IS 'Links the persona to the user who created it';



CREATE TABLE IF NOT EXISTS "public"."plan_features" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "plan_id" "uuid" NOT NULL,
    "max_active_agents" integer,
    "max_conversations_per_month" integer,
    "max_knowledge_items" integer,
    "max_files" integer,
    "max_storage_mb" integer,
    "can_human_escalation" boolean DEFAULT false,
    "can_web_search" boolean DEFAULT false,
    "can_collect_files" boolean DEFAULT false,
    "can_collect_phone" boolean DEFAULT false,
    "can_multi_language" boolean DEFAULT false,
    "can_remove_powered_by" boolean DEFAULT false,
    "can_custom_domain" boolean DEFAULT false,
    "has_custom_onboarding" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL
);


ALTER TABLE "public"."plan_features" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."plans" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" character varying(255) NOT NULL,
    "is_active" boolean DEFAULT true,
    "stripe_price_id" character varying(255) NOT NULL,
    "stripe_product_id" character varying(255) NOT NULL,
    "monthly_price" numeric(10,2) NOT NULL,
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL
);


ALTER TABLE "public"."plans" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_at" timestamp with time zone DEFAULT "now"(),
    "full_name" "text",
    "avatar_url" "text",
    "organization_id" "uuid",
    "email" "text",
    "first_name" "text",
    "last_name" "text",
    "avatar_image" "text"
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


COMMENT ON COLUMN "public"."profiles"."first_name" IS 'User''s first name for welcome form';



COMMENT ON COLUMN "public"."profiles"."last_name" IS 'User''s last name for welcome form';



COMMENT ON COLUMN "public"."profiles"."avatar_image" IS 'URL for user''s avatar image';



CREATE TABLE IF NOT EXISTS "public"."system_prompts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "key" "text" NOT NULL,
    "title" "text" NOT NULL,
    "content" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL
);


ALTER TABLE "public"."system_prompts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."template_behaviors" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "description" "text" NOT NULL,
    "category" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "comment" "text",
    "emoji" character varying(10)
);


ALTER TABLE "public"."template_behaviors" OWNER TO "postgres";


COMMENT ON TABLE "public"."template_behaviors" IS 'Template behaviors that can be added to agents from the behavior gallery';



COMMENT ON COLUMN "public"."template_behaviors"."comment" IS 'Internal notes about this template behavior';



COMMENT ON COLUMN "public"."template_behaviors"."emoji" IS 'Emoji icon for template behavior display';



CREATE TABLE IF NOT EXISTS "public"."vector_store_mappings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "vector_store_id" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "agent_id" "uuid"
);


ALTER TABLE "public"."vector_store_mappings" OWNER TO "postgres";


ALTER TABLE ONLY "public"."agent_chat_history"
    ADD CONSTRAINT "agent_chat_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."agent_chat_users"
    ADD CONSTRAINT "agent_chat_users_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."agent_usage_stats"
    ADD CONSTRAINT "agent_usage_stats_agent_id_date_key" UNIQUE ("agent_id", "date");



ALTER TABLE ONLY "public"."agent_usage_stats"
    ADD CONSTRAINT "agent_usage_stats_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."agents"
    ADD CONSTRAINT "agents_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."conversation_discovered_values"
    ADD CONSTRAINT "conversation_discovered_values_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."conversation_field_values"
    ADD CONSTRAINT "conversation_field_values_conversation_id_field_id_key" UNIQUE ("conversation_id", "field_id");



ALTER TABLE ONLY "public"."conversation_field_values"
    ADD CONSTRAINT "conversation_field_values_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."embeddings"
    ADD CONSTRAINT "embeddings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."form_fields"
    ADD CONSTRAINT "form_fields_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."knowledge_items"
    ADD CONSTRAINT "knowledge_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."personas"
    ADD CONSTRAINT "personas_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."plan_features"
    ADD CONSTRAINT "plan_features_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."plans"
    ADD CONSTRAINT "plans_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."behaviors"
    ADD CONSTRAINT "rules_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."template_behaviors"
    ADD CONSTRAINT "seed_rules_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."system_prompts"
    ADD CONSTRAINT "system_prompts_key_key" UNIQUE ("key");



ALTER TABLE ONLY "public"."system_prompts"
    ADD CONSTRAINT "system_prompts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."industries"
    ADD CONSTRAINT "template_categories_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."industries"
    ADD CONSTRAINT "template_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."vector_store_mappings"
    ADD CONSTRAINT "vector_store_mappings_pkey" PRIMARY KEY ("id");



CREATE INDEX "agent_chat_users_email_idx" ON "public"."agent_chat_users" USING "btree" ("email");



CREATE INDEX "agents_fts" ON "public"."agents" USING "gin" ("fts");



CREATE INDEX "conversations_agent_chat_user_id_idx" ON "public"."conversations" USING "btree" ("agent_chat_user_id");



CREATE INDEX "embeddings_embedding_idx" ON "public"."embeddings" USING "ivfflat" ("embedding" "extensions"."vector_cosine_ops");



CREATE INDEX "idx_agent_chat_users_email_org" ON "public"."agent_chat_users" USING "btree" ("email", "organization_id") WHERE ("email" IS NOT NULL);



CREATE INDEX "idx_agents_industry_id" ON "public"."agents" USING "btree" ("industry_id");



CREATE INDEX "idx_behaviors_is_active" ON "public"."behaviors" USING "btree" ("is_active");



CREATE INDEX "idx_conversation_discovered_values_conversation_id" ON "public"."conversation_discovered_values" USING "btree" ("conversation_id");



CREATE INDEX "idx_conversation_field_values_conversation_id" ON "public"."conversation_field_values" USING "btree" ("conversation_id");



CREATE INDEX "idx_conversations_priority" ON "public"."conversations" USING "btree" ("priority") WHERE ("priority" IS NOT NULL);



CREATE INDEX "idx_conversations_sentiment" ON "public"."conversations" USING "btree" ("sentiment") WHERE ("sentiment" IS NOT NULL);



CREATE INDEX "idx_conversations_status" ON "public"."conversations" USING "btree" ("status");



CREATE INDEX "idx_conversations_tags" ON "public"."conversations" USING "gin" ("tags") WHERE ("array_length"("tags", 1) > 0);



CREATE INDEX "idx_conversations_user_type" ON "public"."conversations" USING "btree" ("user_type") WHERE ("user_type" IS NOT NULL);



CREATE INDEX "idx_discovered_values_conversation" ON "public"."conversation_discovered_values" USING "btree" ("conversation_id");



CREATE INDEX "idx_form_fields_field_type" ON "public"."form_fields" USING "btree" ("field_type");



CREATE INDEX "idx_knowledge_items_agent_id" ON "public"."knowledge_items" USING "btree" ("agent_id");



CREATE INDEX "idx_knowledge_items_agent_org" ON "public"."knowledge_items" USING "btree" ("agent_id", "organization_id");



CREATE INDEX "idx_knowledge_items_vector_store_id" ON "public"."knowledge_items" USING "btree" ("vector_store_id");



CREATE INDEX "idx_knowledge_items_vector_store_status" ON "public"."knowledge_items" USING "btree" ("vector_store_status");



CREATE INDEX "idx_messages_conversation_id" ON "public"."messages" USING "btree" ("conversation_id");



CREATE INDEX "idx_messages_created_at" ON "public"."messages" USING "btree" ("created_at");



CREATE INDEX "idx_organizations_industry_id" ON "public"."organizations" USING "btree" ("industry_id");



CREATE INDEX "idx_rules_agent_id" ON "public"."behaviors" USING "btree" ("agent_id");



CREATE UNIQUE INDEX "idx_vector_store_mappings_org" ON "public"."vector_store_mappings" USING "btree" ("organization_id") WHERE ("agent_id" IS NULL);



CREATE UNIQUE INDEX "idx_vector_store_mappings_org_agent" ON "public"."vector_store_mappings" USING "btree" ("organization_id", "agent_id") WHERE ("agent_id" IS NOT NULL);



CREATE INDEX "knowledge_items_organization_id_idx" ON "public"."knowledge_items" USING "btree" ("organization_id");



CREATE INDEX "knowledge_items_type_idx" ON "public"."knowledge_items" USING "btree" ("type");



CREATE OR REPLACE TRIGGER "create_org_on_user_creation" AFTER INSERT ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."create_org_on_user_creation"();



CREATE OR REPLACE TRIGGER "discovered_value_updated" BEFORE UPDATE ON "public"."conversation_discovered_values" FOR EACH ROW EXECUTE FUNCTION "public"."handle_discovered_value_updated"();



CREATE OR REPLACE TRIGGER "update_subscription_status_trigger" BEFORE UPDATE ON "public"."organizations" FOR EACH ROW EXECUTE FUNCTION "public"."update_subscription_status"();



CREATE OR REPLACE TRIGGER "update_system_prompts_updated_at" BEFORE UPDATE ON "public"."system_prompts" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_template_category_updated_at" BEFORE UPDATE ON "public"."industries" FOR EACH ROW EXECUTE FUNCTION "public"."update_template_category_updated_at"();



ALTER TABLE ONLY "public"."agent_chat_history"
    ADD CONSTRAINT "agent_chat_history_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agent_chat_users"
    ADD CONSTRAINT "agent_chat_users_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."agent_usage_stats"
    ADD CONSTRAINT "agent_usage_stats_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agents"
    ADD CONSTRAINT "agents_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."agents"
    ADD CONSTRAINT "agents_industry_id_fkey" FOREIGN KEY ("industry_id") REFERENCES "public"."industries"("id");



ALTER TABLE ONLY "public"."agents"
    ADD CONSTRAINT "agents_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."agents"
    ADD CONSTRAINT "agents_template_source_id_fkey" FOREIGN KEY ("template_source_id") REFERENCES "public"."agents"("id");



ALTER TABLE ONLY "public"."conversation_discovered_values"
    ADD CONSTRAINT "conversation_discovered_values_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id");



ALTER TABLE ONLY "public"."conversation_field_values"
    ADD CONSTRAINT "conversation_field_values_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."conversation_field_values"
    ADD CONSTRAINT "conversation_field_values_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "public"."form_fields"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_agent_chat_user_id_fkey" FOREIGN KEY ("agent_chat_user_id") REFERENCES "public"."agent_chat_users"("id");



ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agent_chat_history"
    ADD CONSTRAINT "fk_agent_chat" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."agents"
    ADD CONSTRAINT "fk_agent_persona" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."agent_usage_stats"
    ADD CONSTRAINT "fk_agent_usage" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."form_fields"
    ADD CONSTRAINT "form_fields_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."knowledge_items"
    ADD CONSTRAINT "knowledge_items_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."knowledge_items"
    ADD CONSTRAINT "knowledge_items_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."knowledge_items"
    ADD CONSTRAINT "knowledge_items_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_industry_id_fkey" FOREIGN KEY ("industry_id") REFERENCES "public"."industries"("id");



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id");



ALTER TABLE ONLY "public"."personas"
    ADD CONSTRAINT "personas_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."personas"
    ADD CONSTRAINT "personas_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."plan_features"
    ADD CONSTRAINT "plan_features_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."behaviors"
    ADD CONSTRAINT "rules_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."behaviors"
    ADD CONSTRAINT "rules_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."vector_store_mappings"
    ADD CONSTRAINT "vector_store_mappings_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."vector_store_mappings"
    ADD CONSTRAINT "vector_store_mappings_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id");



CREATE POLICY "Allow all access to seed_rules during development" ON "public"."template_behaviors" USING (true);



CREATE POLICY "Allow anon to view all conversations" ON "public"."conversations" FOR SELECT TO "anon" USING (("user_id" IS NULL));



CREATE POLICY "Allow authenticated delete access" ON "public"."personas" FOR DELETE TO "authenticated" USING (("auth"."uid"() IN ( SELECT "profiles"."id"
   FROM "public"."profiles"
  WHERE ("profiles"."organization_id" = "personas"."organization_id"))));



CREATE POLICY "Allow authenticated insert access" ON "public"."personas" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() IN ( SELECT "profiles"."id"
   FROM "public"."profiles"
  WHERE ("profiles"."organization_id" = "personas"."organization_id"))));



CREATE POLICY "Allow authenticated read access" ON "public"."personas" FOR SELECT TO "authenticated" USING (("auth"."uid"() IN ( SELECT "profiles"."id"
   FROM "public"."profiles"
  WHERE ("profiles"."organization_id" = "personas"."organization_id"))));



CREATE POLICY "Allow authenticated update access" ON "public"."personas" FOR UPDATE TO "authenticated" USING (("auth"."uid"() IN ( SELECT "profiles"."id"
   FROM "public"."profiles"
  WHERE ("profiles"."organization_id" = "personas"."organization_id")))) WITH CHECK (("auth"."uid"() IN ( SELECT "profiles"."id"
   FROM "public"."profiles"
  WHERE ("profiles"."organization_id" = "personas"."organization_id"))));



CREATE POLICY "Allow insert on org agents or template agents" ON "public"."form_fields" FOR INSERT WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND (EXISTS ( SELECT 1
   FROM ("public"."agents" "a"
     LEFT JOIN "public"."profiles" "p" ON (("a"."organization_id" = "p"."organization_id")))
  WHERE (("a"."id" = "form_fields"."agent_id") AND (("p"."id" = "auth"."uid"()) OR ("a"."is_template" = true)))))));



CREATE POLICY "Allow internal users insert access to org messages" ON "public"."messages" FOR INSERT WITH CHECK ((("auth"."role"() = 'authenticated'::"text") AND ("sender_type" = 'user'::"public"."message_sender_type") AND ("sender_id" = ("auth"."uid"())::"text") AND (EXISTS ( SELECT 1
   FROM (("public"."conversations" "c"
     JOIN "public"."agents" "a" ON (("c"."agent_id" = "a"."id")))
     JOIN "public"."profiles" "p" ON (("a"."organization_id" = "p"."organization_id")))
  WHERE (("c"."id" = "messages"."conversation_id") AND ("p"."id" = "auth"."uid"()))))));



CREATE POLICY "Allow internal users read access to org messages" ON "public"."messages" FOR SELECT USING ((("auth"."role"() = 'authenticated'::"text") AND (EXISTS ( SELECT 1
   FROM (("public"."conversations" "c"
     JOIN "public"."agents" "a" ON (("c"."agent_id" = "a"."id")))
     JOIN "public"."profiles" "p" ON (("a"."organization_id" = "p"."organization_id")))
  WHERE (("c"."id" = "messages"."conversation_id") AND ("p"."id" = "auth"."uid"()))))));



CREATE POLICY "Allow public access to conversations with null user_id" ON "public"."conversations" USING ((("user_id" IS NULL) OR ("auth"."uid"() = "user_id")));



CREATE POLICY "Allow public read access to public agent messages" ON "public"."messages" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM ("public"."conversations" "c"
     JOIN "public"."agents" "a" ON (("c"."agent_id" = "a"."id")))
  WHERE (("c"."id" = "messages"."conversation_id") AND ("a"."is_public" = true)))));



CREATE POLICY "Allow public users to add messages to public conversations" ON "public"."messages" FOR INSERT WITH CHECK (("conversation_id" IN ( SELECT "conversations"."id"
   FROM "public"."conversations"
  WHERE ("conversations"."user_id" IS NULL))));



CREATE POLICY "Allow public users to create conversations with null user_id" ON "public"."conversations" FOR INSERT WITH CHECK (("user_id" IS NULL));



CREATE POLICY "Allow public users to update public conversations" ON "public"."conversations" FOR UPDATE USING (("user_id" IS NULL));



CREATE POLICY "Allow public users to view messages in public conversations" ON "public"."messages" FOR SELECT USING (("conversation_id" IN ( SELECT "conversations"."id"
   FROM "public"."conversations"
  WHERE ("conversations"."user_id" IS NULL))));



CREATE POLICY "Allow public users to view public conversations" ON "public"."conversations" FOR SELECT USING (("user_id" IS NULL));



CREATE POLICY "Allow read access to org or template form fields" ON "public"."form_fields" FOR SELECT USING ((("auth"."role"() = 'authenticated'::"text") AND (EXISTS ( SELECT 1
   FROM ("public"."agents" "a"
     LEFT JOIN "public"."profiles" "p" ON (("a"."organization_id" = "p"."organization_id")))
  WHERE (("a"."id" = "form_fields"."agent_id") AND (("p"."id" = "auth"."uid"()) OR ("a"."is_template" = true)))))));



CREATE POLICY "Allow reading organization personas" ON "public"."personas" FOR SELECT TO "authenticated" USING (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));



CREATE POLICY "Allow reading system personas" ON "public"."personas" FOR SELECT TO "authenticated" USING (("organization_id" IS NULL));



CREATE POLICY "Public users can view active agents with public_id" ON "public"."agents" FOR SELECT USING ((("is_active" = true) AND ("public_id" IS NOT NULL)));



CREATE POLICY "Service role can manage all discovered values" ON "public"."conversation_discovered_values" USING ((("auth"."jwt"() ->> 'role'::"text") = 'service_role'::"text"));



CREATE POLICY "Super admin can delete all agents" ON "public"."agents" FOR DELETE USING ((EXISTS ( SELECT 1
   FROM ("public"."profiles" "p"
     JOIN "public"."organizations" "o" ON (("p"."organization_id" = "o"."id")))
  WHERE (("p"."id" = "auth"."uid"()) AND ("o"."is_super_admin" = true)))));



CREATE POLICY "Super admin can insert all agents" ON "public"."agents" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."profiles" "p"
     JOIN "public"."organizations" "o" ON (("p"."organization_id" = "o"."id")))
  WHERE (("p"."id" = "auth"."uid"()) AND ("o"."is_super_admin" = true)))));



CREATE POLICY "Super admin can view all agents" ON "public"."agents" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM ("public"."profiles" "p"
     JOIN "public"."organizations" "o" ON (("p"."organization_id" = "o"."id")))
  WHERE (("p"."id" = "auth"."uid"()) AND ("o"."is_super_admin" = true)))));



CREATE POLICY "Super admins can manage system prompts" ON "public"."system_prompts" USING ((EXISTS ( SELECT 1
   FROM ("public"."profiles"
     JOIN "public"."organizations" ON (("profiles"."organization_id" = "organizations"."id")))
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("organizations"."is_super_admin" = true)))));



CREATE POLICY "Users can access field values for their organization's conversa" ON "public"."conversation_field_values" USING (("conversation_id" IN ( SELECT "conversations"."id"
   FROM "public"."conversations"
  WHERE ("conversations"."agent_id" IN ( SELECT "agents"."id"
           FROM "public"."agents"
          WHERE ("agents"."organization_id" IN ( SELECT "profiles"."organization_id"
                   FROM "public"."profiles"
                  WHERE ("profiles"."id" = "auth"."uid"()))))))));



CREATE POLICY "Users can create agents in their organization" ON "public"."agents" FOR INSERT WITH CHECK ("public"."user_belongs_to_organization"("organization_id"));



CREATE POLICY "Users can create knowledge items in their organization" ON "public"."knowledge_items" FOR INSERT WITH CHECK (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));



CREATE POLICY "Users can create/update/delete form fields for their organizati" ON "public"."form_fields" USING (("agent_id" IN ( SELECT "agents"."id"
   FROM "public"."agents"
  WHERE ("agents"."organization_id" IN ( SELECT "profiles"."organization_id"
           FROM "public"."profiles"
          WHERE ("profiles"."id" = "auth"."uid"()))))));



CREATE POLICY "Users can delete agents in their organization" ON "public"."agents" FOR DELETE USING ("public"."user_belongs_to_organization"("organization_id"));



CREATE POLICY "Users can delete knowledge items in their organization" ON "public"."knowledge_items" FOR DELETE USING (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));



CREATE POLICY "Users can delete messages in their conversations" ON "public"."messages" FOR DELETE USING ((( SELECT "conversations"."user_id"
   FROM "public"."conversations"
  WHERE ("conversations"."id" = "messages"."conversation_id")) = "auth"."uid"()));



CREATE POLICY "Users can delete their organization agents" ON "public"."agents" FOR DELETE USING ((("organization_id" IN ( SELECT "p"."organization_id"
   FROM "public"."profiles" "p"
  WHERE ("p"."id" = "auth"."uid"()))) AND ("is_template" = false)));



CREATE POLICY "Users can delete their own conversations" ON "public"."conversations" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert agents in their organization" ON "public"."agents" FOR INSERT WITH CHECK ((("organization_id" IN ( SELECT "p"."organization_id"
   FROM "public"."profiles" "p"
  WHERE ("p"."id" = "auth"."uid"()))) AND ("is_template" = false)));



CREATE POLICY "Users can insert messages to their conversations" ON "public"."messages" FOR INSERT WITH CHECK ((( SELECT "conversations"."user_id"
   FROM "public"."conversations"
  WHERE ("conversations"."id" = "messages"."conversation_id")) = "auth"."uid"()));



CREATE POLICY "Users can insert only their own profile" ON "public"."profiles" FOR INSERT WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "Users can insert organizations" ON "public"."organizations" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Users can insert their own conversations" ON "public"."conversations" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can read only their own profile" ON "public"."profiles" FOR SELECT USING (("auth"."uid"() = "id"));



CREATE POLICY "Users can read organizations they belong to" ON "public"."organizations" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."organization_id" = "organizations"."id") AND ("profiles"."id" = "auth"."uid"())))));



CREATE POLICY "Users can select their own conversations" ON "public"."conversations" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update knowledge items in their organization" ON "public"."knowledge_items" FOR UPDATE USING (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));



CREATE POLICY "Users can update messages in their conversations" ON "public"."messages" FOR UPDATE USING ((( SELECT "conversations"."user_id"
   FROM "public"."conversations"
  WHERE ("conversations"."id" = "messages"."conversation_id")) = "auth"."uid"()));



CREATE POLICY "Users can update only their own profile" ON "public"."profiles" FOR UPDATE USING (("auth"."uid"() = "id"));



CREATE POLICY "Users can update organizations they belong to" ON "public"."organizations" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."organization_id" = "organizations"."id") AND ("profiles"."id" = "auth"."uid"())))));



CREATE POLICY "Users can update own profile" ON "public"."profiles" FOR UPDATE USING (("auth"."uid"() = "id"));



CREATE POLICY "Users can update their organizations" ON "public"."organizations" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."organization_id" = "organizations"."id") AND ("profiles"."id" = "auth"."uid"())))));



CREATE POLICY "Users can update their own conversations" ON "public"."conversations" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view agents in their organization" ON "public"."agents" FOR SELECT USING ("public"."user_belongs_to_organization"("organization_id"));



CREATE POLICY "Users can view chat history for agents in their organization" ON "public"."agent_chat_history" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM ("public"."agents" "a"
     JOIN "public"."profiles" "p" ON (("a"."organization_id" = "p"."organization_id")))
  WHERE (("a"."id" = "agent_chat_history"."agent_id") AND ("p"."id" = "auth"."uid"())))));



CREATE POLICY "Users can view discovered values for their conversations" ON "public"."conversation_discovered_values" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM (("public"."conversations" "c"
     JOIN "public"."agents" "a" ON (("c"."agent_id" = "a"."id")))
     JOIN "public"."profiles" "p" ON (("p"."organization_id" = "a"."organization_id")))
  WHERE (("c"."id" = "conversation_discovered_values"."conversation_id") AND ("p"."id" = "auth"."uid"())))));



CREATE POLICY "Users can view form fields for their organization's agents" ON "public"."form_fields" FOR SELECT USING (("agent_id" IN ( SELECT "agents"."id"
   FROM "public"."agents"
  WHERE ("agents"."organization_id" IN ( SELECT "profiles"."organization_id"
           FROM "public"."profiles"
          WHERE ("profiles"."id" = "auth"."uid"()))))));



CREATE POLICY "Users can view knowledge items from their organization" ON "public"."knowledge_items" FOR SELECT USING (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));



CREATE POLICY "Users can view messages from their conversations" ON "public"."messages" FOR SELECT USING ((( SELECT "conversations"."user_id"
   FROM "public"."conversations"
  WHERE ("conversations"."id" = "messages"."conversation_id")) = "auth"."uid"()));



CREATE POLICY "Users can view own profile" ON "public"."profiles" FOR SELECT USING (("auth"."uid"() = "id"));



CREATE POLICY "Users can view their organization agents" ON "public"."agents" FOR SELECT USING ((("organization_id" IN ( SELECT "p"."organization_id"
   FROM "public"."profiles" "p"
  WHERE ("p"."id" = "auth"."uid"()))) OR ("is_template" = true)));



CREATE POLICY "Users can view their organizations" ON "public"."organizations" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."organization_id" = "organizations"."id") AND ("profiles"."id" = "auth"."uid"())))));



CREATE POLICY "Users can view usage stats for agents in their organization" ON "public"."agent_usage_stats" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM ("public"."agents" "a"
     JOIN "public"."profiles" "p" ON (("a"."organization_id" = "p"."organization_id")))
  WHERE (("a"."id" = "agent_usage_stats"."agent_id") AND ("p"."id" = "auth"."uid"())))));



ALTER TABLE "public"."agent_chat_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."agent_usage_stats" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."agents" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "agents_update_policy" ON "public"."agents" FOR UPDATE USING (((EXISTS ( SELECT 1
   FROM ("public"."profiles" "p"
     JOIN "public"."organizations" "o" ON (("p"."organization_id" = "o"."id")))
  WHERE (("p"."id" = "auth"."uid"()) AND ("o"."is_super_admin" = true)))) OR (EXISTS ( SELECT 1
   FROM "public"."profiles" "p"
  WHERE (("p"."id" = "auth"."uid"()) AND ("p"."organization_id" = "agents"."organization_id"))))));



ALTER TABLE "public"."behaviors" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."conversation_discovered_values" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."conversation_field_values" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "delete_rules" ON "public"."behaviors" FOR DELETE USING (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));



ALTER TABLE "public"."form_fields" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "insert_rules" ON "public"."behaviors" FOR INSERT WITH CHECK (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));



ALTER TABLE "public"."knowledge_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."messages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."personas" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "public read of form_fields for public agents" ON "public"."form_fields" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."agents"
  WHERE (("agents"."id" = "form_fields"."agent_id") AND ("agents"."is_active" = true) AND ("agents"."public_id" IS NOT NULL)))));



CREATE POLICY "read_rules" ON "public"."behaviors" FOR SELECT USING (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));



ALTER TABLE "public"."system_prompts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."template_behaviors" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "update_rules" ON "public"."behaviors" FOR UPDATE USING (("organization_id" IN ( SELECT "profiles"."organization_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"()))));





ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


CREATE PUBLICATION "supabase_realtime_messages_publication" WITH (publish = 'insert, update, delete, truncate');


-- ALTER PUBLICATION "supabase_realtime_messages_publication" OWNER TO "supabase_admin"; -- Commented out for local development








GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";































































































































































































































































































































































































































































































































































GRANT ALL ON FUNCTION "public"."airtable_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."airtable_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."airtable_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."airtable_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."airtable_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."airtable_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."airtable_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."airtable_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."airtable_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."airtable_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."airtable_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."airtable_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."auth0_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."auth0_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."auth0_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."auth0_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."auth0_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."auth0_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."auth0_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."auth0_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."auth0_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."auth0_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."auth0_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."auth0_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."big_query_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."big_query_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."big_query_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."big_query_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."big_query_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."big_query_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."big_query_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."big_query_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."big_query_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."big_query_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."big_query_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."big_query_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."click_house_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."click_house_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."click_house_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."click_house_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."click_house_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."click_house_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."click_house_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."click_house_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."click_house_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."click_house_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."click_house_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."click_house_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."cognito_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."cognito_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."cognito_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."cognito_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."cognito_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."cognito_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."cognito_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."cognito_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."cognito_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."cognito_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."cognito_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."cognito_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."create_org_on_user_creation"() TO "anon";
GRANT ALL ON FUNCTION "public"."create_org_on_user_creation"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_org_on_user_creation"() TO "service_role";



GRANT ALL ON FUNCTION "public"."create_organization"("org_name" "text", "user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."create_organization"("org_name" "text", "user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_organization"("org_name" "text", "user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."firebase_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."firebase_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."firebase_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."firebase_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."firebase_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."firebase_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."firebase_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."firebase_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."firebase_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."firebase_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."firebase_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."firebase_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_conversation_discovered_values"("conv_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_conversation_discovered_values"("conv_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_conversation_discovered_values"("conv_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_discovered_values"("conv_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_discovered_values"("conv_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_discovered_values"("conv_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "public"."organizations" TO "anon";
GRANT ALL ON TABLE "public"."organizations" TO "authenticated";
GRANT ALL ON TABLE "public"."organizations" TO "service_role";



GRANT ALL ON FUNCTION "public"."get_organization_by_id"("org_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_organization_by_id"("org_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_organization_by_id"("org_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "public"."knowledge_items" TO "anon";
GRANT ALL ON TABLE "public"."knowledge_items" TO "authenticated";
GRANT ALL ON TABLE "public"."knowledge_items" TO "service_role";



GRANT ALL ON FUNCTION "public"."get_public_knowledge"("org_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_public_knowledge"("org_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_public_knowledge"("org_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "public"."behaviors" TO "anon";
GRANT ALL ON TABLE "public"."behaviors" TO "authenticated";
GRANT ALL ON TABLE "public"."behaviors" TO "service_role";



GRANT ALL ON FUNCTION "public"."get_public_rules"("org_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_public_rules"("org_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_public_rules"("org_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_discovered_value_updated"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_discovered_value_updated"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_discovered_value_updated"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."hello_world_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."hello_world_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."hello_world_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."hello_world_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."increment_org_usage"("org_id" "uuid", "inc_files" integer, "inc_storage" double precision) TO "anon";
GRANT ALL ON FUNCTION "public"."increment_org_usage"("org_id" "uuid", "inc_files" integer, "inc_storage" double precision) TO "authenticated";
GRANT ALL ON FUNCTION "public"."increment_org_usage"("org_id" "uuid", "inc_files" integer, "inc_storage" double precision) TO "service_role";



GRANT ALL ON FUNCTION "public"."increment_organization_counter"("org_id" "uuid", "counter_name" "text", "increment_by" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."increment_organization_counter"("org_id" "uuid", "counter_name" "text", "increment_by" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."increment_organization_counter"("org_id" "uuid", "counter_name" "text", "increment_by" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."is_super_admin"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_super_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_super_admin"() TO "service_role";



GRANT ALL ON FUNCTION "public"."logflare_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."logflare_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."logflare_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."logflare_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."logflare_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."logflare_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."logflare_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."logflare_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."logflare_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."logflare_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."logflare_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."logflare_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";






GRANT ALL ON FUNCTION "public"."mssql_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."mssql_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."mssql_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."mssql_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."mssql_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."mssql_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."mssql_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."mssql_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."mssql_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."mssql_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."mssql_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."mssql_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."redis_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."redis_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."redis_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."redis_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."redis_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."redis_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."redis_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."redis_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."redis_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."redis_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."redis_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."redis_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."reset_monthly_conversations"() TO "anon";
GRANT ALL ON FUNCTION "public"."reset_monthly_conversations"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."reset_monthly_conversations"() TO "service_role";



GRANT ALL ON FUNCTION "public"."s3_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."s3_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."s3_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."s3_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."s3_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."s3_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."s3_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."s3_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."s3_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."s3_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."s3_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."s3_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."stripe_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."stripe_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."stripe_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."stripe_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."stripe_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."stripe_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."stripe_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."stripe_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."stripe_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."stripe_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."stripe_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."stripe_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_subscription_status"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_subscription_status"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_subscription_status"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_template_category_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_template_category_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_template_category_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



GRANT ALL ON FUNCTION "public"."user_belongs_to_organization"("org_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."user_belongs_to_organization"("org_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."user_belongs_to_organization"("org_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."wasm_fdw_handler"() TO "postgres";
GRANT ALL ON FUNCTION "public"."wasm_fdw_handler"() TO "anon";
GRANT ALL ON FUNCTION "public"."wasm_fdw_handler"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."wasm_fdw_handler"() TO "service_role";



GRANT ALL ON FUNCTION "public"."wasm_fdw_meta"() TO "postgres";
GRANT ALL ON FUNCTION "public"."wasm_fdw_meta"() TO "anon";
GRANT ALL ON FUNCTION "public"."wasm_fdw_meta"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."wasm_fdw_meta"() TO "service_role";



GRANT ALL ON FUNCTION "public"."wasm_fdw_validator"("options" "text"[], "catalog" "oid") TO "postgres";
GRANT ALL ON FUNCTION "public"."wasm_fdw_validator"("options" "text"[], "catalog" "oid") TO "anon";
GRANT ALL ON FUNCTION "public"."wasm_fdw_validator"("options" "text"[], "catalog" "oid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."wasm_fdw_validator"("options" "text"[], "catalog" "oid") TO "service_role";




































GRANT ALL ON TABLE "public"."agent_chat_history" TO "anon";
GRANT ALL ON TABLE "public"."agent_chat_history" TO "authenticated";
GRANT ALL ON TABLE "public"."agent_chat_history" TO "service_role";



GRANT ALL ON TABLE "public"."agent_chat_users" TO "anon";
GRANT ALL ON TABLE "public"."agent_chat_users" TO "authenticated";
GRANT ALL ON TABLE "public"."agent_chat_users" TO "service_role";



GRANT ALL ON TABLE "public"."agent_usage_stats" TO "anon";
GRANT ALL ON TABLE "public"."agent_usage_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."agent_usage_stats" TO "service_role";



GRANT ALL ON TABLE "public"."agents" TO "anon";
GRANT ALL ON TABLE "public"."agents" TO "authenticated";
GRANT ALL ON TABLE "public"."agents" TO "service_role";



GRANT ALL ON TABLE "public"."conversation_discovered_values" TO "anon";
GRANT ALL ON TABLE "public"."conversation_discovered_values" TO "authenticated";
GRANT ALL ON TABLE "public"."conversation_discovered_values" TO "service_role";



GRANT ALL ON TABLE "public"."conversation_field_values" TO "anon";
GRANT ALL ON TABLE "public"."conversation_field_values" TO "authenticated";
GRANT ALL ON TABLE "public"."conversation_field_values" TO "service_role";



GRANT ALL ON TABLE "public"."conversations" TO "anon";
GRANT ALL ON TABLE "public"."conversations" TO "authenticated";
GRANT ALL ON TABLE "public"."conversations" TO "service_role";



GRANT ALL ON TABLE "public"."embeddings" TO "anon";
GRANT ALL ON TABLE "public"."embeddings" TO "authenticated";
GRANT ALL ON TABLE "public"."embeddings" TO "service_role";



GRANT ALL ON TABLE "public"."form_fields" TO "anon";
GRANT ALL ON TABLE "public"."form_fields" TO "authenticated";
GRANT ALL ON TABLE "public"."form_fields" TO "service_role";



GRANT ALL ON TABLE "public"."industries" TO "anon";
GRANT ALL ON TABLE "public"."industries" TO "authenticated";
GRANT ALL ON TABLE "public"."industries" TO "service_role";



GRANT ALL ON TABLE "public"."messages" TO "anon";
GRANT ALL ON TABLE "public"."messages" TO "authenticated";
GRANT ALL ON TABLE "public"."messages" TO "service_role";



GRANT ALL ON TABLE "public"."personas" TO "anon";
GRANT ALL ON TABLE "public"."personas" TO "authenticated";
GRANT ALL ON TABLE "public"."personas" TO "service_role";



GRANT ALL ON TABLE "public"."plan_features" TO "anon";
GRANT ALL ON TABLE "public"."plan_features" TO "authenticated";
GRANT ALL ON TABLE "public"."plan_features" TO "service_role";



GRANT ALL ON TABLE "public"."plans" TO "anon";
GRANT ALL ON TABLE "public"."plans" TO "authenticated";
GRANT ALL ON TABLE "public"."plans" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."system_prompts" TO "anon";
GRANT ALL ON TABLE "public"."system_prompts" TO "authenticated";
GRANT ALL ON TABLE "public"."system_prompts" TO "service_role";



GRANT ALL ON TABLE "public"."template_behaviors" TO "anon";
GRANT ALL ON TABLE "public"."template_behaviors" TO "authenticated";
GRANT ALL ON TABLE "public"."template_behaviors" TO "service_role";



GRANT ALL ON TABLE "public"."vector_store_mappings" TO "anon";
GRANT ALL ON TABLE "public"."vector_store_mappings" TO "authenticated";
GRANT ALL ON TABLE "public"."vector_store_mappings" TO "service_role";



GRANT ALL ON TABLE "public"."wrappers_fdw_stats" TO "postgres";
GRANT ALL ON TABLE "public"."wrappers_fdw_stats" TO "anon";
GRANT ALL ON TABLE "public"."wrappers_fdw_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."wrappers_fdw_stats" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "service_role";






























RESET ALL;
