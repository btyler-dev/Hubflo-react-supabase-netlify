-- Add goal column to agents table
ALTER TABLE agents ADD COLUMN IF NOT EXISTS goal TEXT DEFAULT 'support';
COMMENT ON COLUMN agents.goal IS 'The primary purpose of the agent: form, outcome, or support'; 