-- Add allow_web_search column to agents table
ALTER TABLE agents 
ADD COLUMN IF NOT EXISTS allow_web_search VARCHAR(10) NOT NULL DEFAULT 'disabled';

-- Add comment to the column
COMMENT ON COLUMN agents.allow_web_search IS 'Controls whether this agent can use web search capabilities. Values: disabled, enabled. Default: disabled';

-- Create check constraint to limit values to disabled/enabled
ALTER TABLE agents
ADD CONSTRAINT agents_allow_web_search_check 
CHECK (allow_web_search IN ('disabled', 'enabled')); 