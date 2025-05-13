-- Migration to create pre-session field type
COMMENT ON COLUMN public.form_fields.field_type IS 'Field type can be: in_conversation, post_conversation, pre-session';

-- Drop the existing check constraint if it exists
ALTER TABLE public.form_fields
DROP CONSTRAINT IF EXISTS form_fields_field_type_check;

-- Create a new check constraint that includes pre-session
ALTER TABLE public.form_fields
ADD CONSTRAINT form_fields_field_type_check 
CHECK (field_type IN ('in_conversation', 'post_conversation', 'pre-session'));

-- Make sure any existing fields have a default value
UPDATE public.form_fields 
SET field_type = 'in_conversation' 
WHERE field_type IS NULL OR field_type = '';

-- Make field_type NOT NULL to ensure all fields have a type
ALTER TABLE public.form_fields 
ALTER COLUMN field_type SET NOT NULL,
ALTER COLUMN field_type SET DEFAULT 'in_conversation';

-- Add an index to improve query performance when filtering by field_type
CREATE INDEX IF NOT EXISTS idx_form_fields_field_type ON public.form_fields (field_type);

-- Ensure agent_chat_users has a metadata JSON column for storing pre-session field values
ALTER TABLE public.agent_chat_users
ADD COLUMN IF NOT EXISTS pre_session_fields JSONB DEFAULT '{}'::jsonb;

-- Add a created_by_email column to track origination
ALTER TABLE public.agent_chat_users
ADD COLUMN IF NOT EXISTS created_by_email TEXT;
