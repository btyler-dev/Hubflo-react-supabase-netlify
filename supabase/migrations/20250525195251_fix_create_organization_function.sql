-- Fix create_organization function to resolve variable shadowing and use safe JSON construction
-- This addresses the SQL issues identified in code review

CREATE OR REPLACE FUNCTION public.create_organization(org_name TEXT, user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  -- Create the organization with proper onboarding initialization using safe JSON construction
  INSERT INTO public.organizations (
    name,
    onboarding_meta
  )
  VALUES (
    org_name,
    jsonb_build_object(
      'completed', false,
      'current_step', 1,
      'completed_steps', '[]'::jsonb,
      'started_at', NOW()
    )
  )
  RETURNING id INTO new_org_id;
  
  -- Link the organization to the user's profile using the renamed variable
  UPDATE public.profiles
  SET organization_id = new_org_id
  WHERE id = user_id;
END;
$$; 