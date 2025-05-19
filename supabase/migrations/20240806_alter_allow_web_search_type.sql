-- Change allow_web_search from string to JSONB
-- This will enable more granular control over web search capabilities

-- Only perform migration if the table and column exist
DO $$ 
BEGIN
  -- Check if agents table exists and has allow_web_search column
  IF EXISTS (
    SELECT FROM pg_tables 
    WHERE schemaname = 'public' AND tablename = 'agents'
  ) AND EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'agents' AND column_name = 'allow_web_search'
  ) THEN
    -- First, modify the column type to JSONB
    ALTER TABLE public.agents
    ALTER COLUMN allow_web_search TYPE JSONB USING 
    jsonb_build_object(
      'google_search', CASE WHEN allow_web_search = 'enabled' THEN true ELSE false END,
      'company_website', false,
      'selected_links', '[]'::jsonb
    );

    -- Add comment to explain the new structure
    COMMENT ON COLUMN public.agents.allow_web_search IS 
    'JSON object controlling search capabilities: 
    {
      "google_search": boolean, 
      "company_website": boolean,
      "selected_links": string[]
    }';
  END IF;
END
$$; 