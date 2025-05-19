-- Add display_hubflo_branding column to organizations table
-- This column controls whether to show Hubflo branding in chat interfaces
-- Default is TRUE (show branding)

ALTER TABLE public.organizations 
ADD COLUMN display_hubflo_branding BOOLEAN DEFAULT TRUE;

-- Add comment to column for documentation
COMMENT ON COLUMN public.organizations.display_hubflo_branding IS 
'Controls visibility of Hubflo branding in chat interfaces. If false, branding will be hidden.'; 