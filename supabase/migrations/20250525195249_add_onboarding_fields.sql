-- Add onboarding fields to organizations table
-- These fields will store onboarding progress and user responses

-- Company size as a dedicated field for easy querying
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS company_size TEXT;

-- Referral source as a dedicated field for analytics
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS referral_source TEXT;

-- Combined onboarding profile data (includes lead generation info)
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS onboarding_profile JSONB;

-- Onboarding flow metadata
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS onboarding_meta JSONB DEFAULT '{"completed": false, "current_step": 1, "completed_steps": []}'::jsonb;

-- Add comments for documentation
COMMENT ON COLUMN organizations.company_size IS 'Size of the company: just_me, 2_people, 3_5, 6_10, 10_plus, 50_plus';
COMMENT ON COLUMN organizations.referral_source IS 'How the user heard about us: google, linkedin, instagram, facebook, referral, other';
COMMENT ON COLUMN organizations.onboarding_profile IS 'User responses from onboarding flow including business context and lead generation info';
COMMENT ON COLUMN organizations.onboarding_meta IS 'Onboarding flow state and progress tracking';
