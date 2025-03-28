
-- Create a function to securely create an organization and link it to a user
-- This function will run with security definer to bypass RLS policies
CREATE OR REPLACE FUNCTION public.create_organization(org_name TEXT, user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  organization_id UUID;
BEGIN
  -- Create the organization
  INSERT INTO public.organizations (name)
  VALUES (org_name)
  RETURNING id INTO organization_id;
  
  -- Link the organization to the user's profile
  UPDATE public.profiles
  SET organization_id = organization_id
  WHERE id = user_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_organization(TEXT, UUID) TO authenticated;

-- Create RLS policies for organizations table
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Policy for selecting organizations
CREATE POLICY "Users can view their organizations"
ON public.organizations
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.organization_id = organizations.id
      AND profiles.id = auth.uid()
  )
);

-- Policy for updating organizations
CREATE POLICY "Users can update their organizations"
ON public.organizations
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.organization_id = organizations.id
      AND profiles.id = auth.uid()
  )
);

-- Policy for deleting organizations (optional, uncomment if needed)
-- CREATE POLICY "Users can delete their organizations"
-- ON public.organizations
-- FOR DELETE
-- USING (
--   EXISTS (
--     SELECT 1 FROM profiles
--     WHERE profiles.organization_id = organizations.id
--       AND profiles.id = auth.uid()
--   )
-- );
