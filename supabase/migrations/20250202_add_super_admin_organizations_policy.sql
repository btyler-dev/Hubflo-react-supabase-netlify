-- Migration to add super admin access to organizations table
-- This allows super admins to view all organizations for monitoring purposes
-- Uses security definer function to avoid circular reference issues

-- Step 1: Create a private schema if it doesn't exist
CREATE SCHEMA IF NOT EXISTS private;

-- Step 2: Create a security definer function that bypasses RLS
CREATE OR REPLACE FUNCTION private.is_user_super_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER -- This runs with the privileges of the creator (postgres role)
SET search_path = public
AS $$
BEGIN
  -- This function runs with superuser privileges, so it bypasses RLS
  RETURN EXISTS (
    SELECT 1 
    FROM profiles p
    JOIN organizations o ON p.organization_id = o.id
    WHERE p.id = auth.uid() 
      AND o.is_super_admin = true
  );
END;
$$;

-- Step 3: Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION private.is_user_super_admin() TO authenticated;

-- Step 4: Create the super admin policy using our security definer function
CREATE POLICY "Super admin can view all organizations" ON "public"."organizations" 
FOR SELECT 
TO authenticated
USING ((SELECT private.is_user_super_admin()));

-- Step 5: Add helpful comments
COMMENT ON FUNCTION private.is_user_super_admin() IS 'Security definer function to check if current user belongs to a super admin organization. Bypasses RLS to avoid circular references.';
COMMENT ON POLICY "Super admin can view all organizations" ON "public"."organizations" IS 'Allows super admin users to view all organizations for monitoring and administration purposes'; 