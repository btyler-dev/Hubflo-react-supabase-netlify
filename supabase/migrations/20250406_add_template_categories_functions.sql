
-- Create a function to get template categories without exposing the table directly
CREATE OR REPLACE FUNCTION public.get_template_categories()
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) 
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, name, description, created_at, updated_at FROM template_categories ORDER BY name;
$$;
