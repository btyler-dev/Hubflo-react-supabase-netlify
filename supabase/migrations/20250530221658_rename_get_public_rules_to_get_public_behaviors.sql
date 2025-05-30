-- ============================================================================
-- Migration: Create get_public_behaviors function to replace get_public_rules
-- Date: 2025-01-30
-- Description: Creates new function that returns behavior-shaped data with proper naming
-- ============================================================================

-- Create the new function that returns behaviors
CREATE OR REPLACE FUNCTION get_public_behaviors(org_id UUID) 
RETURNS TABLE(
  id UUID, 
  title TEXT, 
  description TEXT, 
  comment TEXT, 
  is_active BOOLEAN, 
  created_at TIMESTAMPTZ, 
  updated_at TIMESTAMPTZ
) AS $$ 
BEGIN 
  RETURN QUERY 
  SELECT 
    b.id, 
    b.title, 
    b.description, 
    b.comment, 
    b.is_active, 
    b.created_at, 
    b.updated_at 
  FROM behaviors b 
  WHERE b.organization_id = org_id 
    AND b.is_active = true; 
END; 
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comment for documentation
COMMENT ON FUNCTION get_public_behaviors(UUID) IS 'Returns active behaviors for a given organization for public access';
