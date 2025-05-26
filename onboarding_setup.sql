-- =====================================================
-- ONBOARDING SYSTEM DATABASE SETUP
-- Execute this SQL in your Supabase SQL Editor
-- =====================================================

-- 1. Add onboarding columns to organizations table (if not already added)
DO $$ 
BEGIN
    -- Add company_size column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'organizations' AND column_name = 'company_size') THEN
        ALTER TABLE organizations ADD COLUMN company_size TEXT;
    END IF;
    
    -- Add referral_source column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'organizations' AND column_name = 'referral_source') THEN
        ALTER TABLE organizations ADD COLUMN referral_source TEXT;
    END IF;
    
    -- Add onboarding_profile column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'organizations' AND column_name = 'onboarding_profile') THEN
        ALTER TABLE organizations ADD COLUMN onboarding_profile JSONB;
    END IF;
    
    -- Add onboarding_meta column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'organizations' AND column_name = 'onboarding_meta') THEN
        ALTER TABLE organizations ADD COLUMN onboarding_meta JSONB;
    END IF;
END $$;

-- 2. Create or replace the fixed create_organization function
CREATE OR REPLACE FUNCTION create_organization(
  user_id UUID,
  organization_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  -- Insert new organization
  INSERT INTO organizations (name, created_at, updated_at)
  VALUES (organization_name, NOW(), NOW())
  RETURNING id INTO new_org_id;
  
  -- Insert organization member
  INSERT INTO organization_members (
    organization_id, 
    user_id, 
    role, 
    created_at, 
    updated_at
  )
  VALUES (
    new_org_id, 
    user_id, 
    'owner', 
    NOW(), 
    NOW()
  );
  
  -- Update user profile with organization_id
  UPDATE profiles 
  SET 
    organization_id = new_org_id,
    updated_at = NOW()
  WHERE id = user_id;
  
  RETURN new_org_id;
END;
$$;

-- 3. Add check constraints for onboarding fields (optional but recommended)
DO $$
BEGIN
    -- Add constraint for company_size if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE table_name = 'organizations' AND constraint_name = 'organizations_company_size_check') THEN
        ALTER TABLE organizations 
        ADD CONSTRAINT organizations_company_size_check 
        CHECK (company_size IN ('just_me', '2_people', '3_5', '6_10', '10_plus', '50_plus'));
    END IF;
    
    -- Add constraint for referral_source if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE table_name = 'organizations' AND constraint_name = 'organizations_referral_source_check') THEN
        ALTER TABLE organizations 
        ADD CONSTRAINT organizations_referral_source_check 
        CHECK (referral_source IN ('google', 'linkedin', 'instagram', 'facebook', 'referral', 'other'));
    END IF;
END $$;

-- 4. Create indexes for better performance (optional but recommended)
CREATE INDEX IF NOT EXISTS idx_organizations_onboarding_meta 
ON organizations USING GIN (onboarding_meta);

CREATE INDEX IF NOT EXISTS idx_organizations_company_size 
ON organizations (company_size);

CREATE INDEX IF NOT EXISTS idx_organizations_referral_source 
ON organizations (referral_source);

-- 5. Update RLS policies if needed (uncomment if you want to add specific policies)
-- ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Policy for users to read their own organization's onboarding data
-- CREATE POLICY "Users can read own organization onboarding" ON organizations
--   FOR SELECT USING (
--     id IN (
--       SELECT organization_id 
--       FROM organization_members 
--       WHERE user_id = auth.uid()
--     )
--   );

-- Policy for users to update their own organization's onboarding data
-- CREATE POLICY "Users can update own organization onboarding" ON organizations
--   FOR UPDATE USING (
--     id IN (
--       SELECT organization_id 
--       FROM organization_members 
--       WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
--     )
--   );

-- 6. Verify the setup
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'organizations' 
  AND column_name IN ('company_size', 'referral_source', 'onboarding_profile', 'onboarding_meta')
ORDER BY column_name;

-- Success message
SELECT 'Onboarding system database setup completed successfully!' as status; 