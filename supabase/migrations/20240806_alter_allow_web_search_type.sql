-- Change allow_web_search from string to JSONB
-- This will enable more granular control over web search capabilities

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