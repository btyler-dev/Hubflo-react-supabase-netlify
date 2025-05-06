
-- Add field_key column if it doesn't exist
ALTER TABLE form_fields 
ADD COLUMN IF NOT EXISTS field_key TEXT;

-- Add description column if it doesn't exist
ALTER TABLE form_fields 
ADD COLUMN IF NOT EXISTS description TEXT;

-- Add options column if it doesn't exist (as TEXT array)
ALTER TABLE form_fields 
ADD COLUMN IF NOT EXISTS options TEXT[]; 
