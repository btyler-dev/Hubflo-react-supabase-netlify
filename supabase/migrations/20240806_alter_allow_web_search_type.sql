-- Modify the allow_web_search column in agents table
-- Change it from character varying(10) to JSONB to support advanced web search settings

-- Only perform migration if the agents table exists
DO $$ 
BEGIN
  -- Check if agents table exists
  IF EXISTS (
    SELECT FROM pg_tables 
    WHERE schemaname = 'public' AND tablename = 'agents'
  ) THEN
    -- Migration: Alter allow_web_search column from character varying(10) to JSONB
    -- This migration preserves existing values by converting 'enabled' to {google_search: true, company_website: false, selected_links: []}
    -- and 'disabled' or null to {google_search: false, company_website: false, selected_links: []}

    -- Add comment explaining the new JSONB structure
    COMMENT ON COLUMN public.agents.allow_web_search IS 
    'JSONB structure with the following properties:
    - google_search (boolean): Whether Google search is enabled
    - company_website (boolean): Whether company website search is enabled  
    - selected_links (array): Array of website URLs the agent can search on
    - links (array): Array of link objects with rich metadata
      {
        "id": string,      // Unique identifier for the link
        "title": string,   // Title of the link
        "url": string,     // URL of the link
        "description": string | null,  // General description of the link
        "ai_instructions": string | null,  // Instructions for how the AI should use this link
        "created_at": string // Timestamp when the link was created
      }
    Example: {"google_search": true, "company_website": true, "links": [{"id": "uuid", "title": "My Link", "url": "https://example.com", "description": "Example site", "ai_instructions": "Use for pricing info", "created_at": "2024-05-19T00:00:00Z"}]}';

    -- Only proceed if the column exists but isn't already JSONB type
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'agents' 
      AND column_name = 'allow_web_search'
      AND data_type != 'jsonb'
    ) THEN
      -- Alter column using a temporary column to preserve data
      ALTER TABLE public.agents 
      ADD COLUMN allow_web_search_jsonb JSONB;

      -- Convert existing values to JSONB
      UPDATE public.agents
      SET allow_web_search_jsonb = CASE
        WHEN allow_web_search = 'enabled' THEN 
          jsonb_build_object(
            'google_search', true,
            'company_website', false,
            'selected_links', jsonb_build_array()
          )
        ELSE 
          jsonb_build_object(
            'google_search', false,
            'company_website', false,
            'selected_links', jsonb_build_array()
          )
      END;

      -- Drop the old column and rename the new one
      ALTER TABLE public.agents DROP COLUMN allow_web_search;
      ALTER TABLE public.agents RENAME COLUMN allow_web_search_jsonb TO allow_web_search;
    END IF;
  END IF;
END;
$$; 

-- UPDATE 2024-05-19: The schema has been updated to include a 'links' array with rich metadata in addition to 'selected_links'.
-- The 'links' array allows for more detailed information about each link, including custom instructions for the AI.
-- The 'selected_links' array is retained for backward compatibility but is deprecated.
--
-- The new structure looks like:
-- {
--   "google_search": boolean,
--   "company_website": boolean,
--   "selected_links": string[], (deprecated)
--   "links": [
--     {
--       "id": "string (uuid)",
--       "title": "string",
--       "url": "string",
--       "description": "string | null",
--       "ai_instructions": "string | null",
--       "created_at": "string (timestamp)"
--     },
--     ...
--   ]
-- } 