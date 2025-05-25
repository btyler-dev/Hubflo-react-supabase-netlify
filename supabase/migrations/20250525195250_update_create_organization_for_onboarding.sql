-- Update create_organization function to initialize onboarding fields for new organizations
-- This ensures new organizations are properly set up for the onboarding flow

CREATE OR REPLACE FUNCTION public.create_organization(org_name TEXT, user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  organization_id UUID;
BEGIN
  -- Create the organization with proper onboarding initialization
  INSERT INTO public.organizations (
    name,
    onboarding_meta
  )
  VALUES (
    org_name,
    '{"completed": false, "current_step": 1, "completed_steps": [], "started_at": "' || NOW()::text || '"}'::jsonb
  )
  RETURNING id INTO organization_id;
  
  -- Link the organization to the user's profile
  UPDATE public.profiles
  SET organization_id = organization_id
  WHERE id = user_id;
END;
$$; 