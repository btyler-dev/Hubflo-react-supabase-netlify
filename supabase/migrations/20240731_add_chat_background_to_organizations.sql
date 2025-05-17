-- Add chat_background property to organizations table
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS chat_background TEXT DEFAULT 'Default - Linear Background';

-- Add comment explaining the field
COMMENT ON COLUMN organizations.chat_background IS 'Selected background image or style for the chat interface'; 