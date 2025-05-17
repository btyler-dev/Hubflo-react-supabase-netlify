-- Add allow_web_search column to agents table
-- Only if the agents table exists (to avoid errors in fresh PR environments)
DO $$ 
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'agents') THEN
    -- Add the column only if the table exists
    ALTER TABLE agents 
    ADD COLUMN IF NOT EXISTS allow_web_search VARCHAR(10) NOT NULL DEFAULT 'disabled';

    -- Add comment to the column
    COMMENT ON COLUMN agents.allow_web_search IS 'Controls whether this agent can use web search capabilities. Values: disabled, enabled. Default: disabled';

    -- Create check constraint to limit values to disabled/enabled
    ALTER TABLE agents
    ADD CONSTRAINT agents_allow_web_search_check 
    CHECK (allow_web_search IN ('disabled', 'enabled'));
  END IF;
END
$$; 