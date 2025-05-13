-- Migration to add name and email toggle support

-- Add comment to document the structure of the contact_info JSON
COMMENT ON COLUMN public.agents.contact_info IS 'Stores contact-related settings like requireName, requireEmail, requirePhoneNumber (boolean flags)';

-- Make sure any agents without contact_info JSON have a default structure
UPDATE public.agents
SET contact_info = '{"requirePhoneNumber": true, "requireName": true, "requireEmail": true}'::jsonb
WHERE contact_info IS NULL OR contact_info::text = '{}';

-- For existing agents that have contact_info but no specific name/email flags,
-- add the flags with default values (true = required/enabled)
UPDATE public.agents
SET contact_info = jsonb_set(
  jsonb_set(
    contact_info,
    '{requireName}',
    'true',
    true
  ),
  '{requireEmail}',
  'true',
  true
)
WHERE contact_info IS NOT NULL AND contact_info::text != '{}' AND
      (contact_info->>'requireName' IS NULL OR contact_info->>'requireEmail' IS NULL);
