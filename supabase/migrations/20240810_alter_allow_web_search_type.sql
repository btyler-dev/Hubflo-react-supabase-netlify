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
    Example: {"google_search": true, "company_website": true, "selected_links": ["https://example.com"]}';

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
END
$$; 