-- Add constraints for onboarding fields to ensure data integrity

-- Add constraint for company_size
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE table_name = 'organizations' AND constraint_name = 'organizations_company_size_check') THEN
        ALTER TABLE organizations 
        ADD CONSTRAINT organizations_company_size_check 
        CHECK (company_size IN ('just_me', '2_people', '3_5', '6_10', '10_plus', '50_plus'));
    END IF;
END $$;

-- Add constraint for referral_source
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE table_name = 'organizations' AND constraint_name = 'organizations_referral_source_check') THEN
        ALTER TABLE organizations 
        ADD CONSTRAINT organizations_referral_source_check 
        CHECK (referral_source IN ('google', 'linkedin', 'instagram', 'facebook', 'referral', 'other'));
    END IF;
END $$; 