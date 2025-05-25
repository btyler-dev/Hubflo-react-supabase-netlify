-- ============================================================================
-- Migration: Convert Template Categories to Industries System
-- Date: 2025-01-18
-- Description: Rename template_categories to industries, add industry relationships
-- ============================================================================

-- 1. Rename template_categories table to industries
ALTER TABLE template_categories RENAME TO industries;

-- 2. Add emoji field to industries table
ALTER TABLE industries ADD COLUMN emoji VARCHAR(10);

-- 3. Add new columns to agents table
ALTER TABLE agents 
ADD COLUMN industry_id UUID REFERENCES industries(id) ON DELETE SET NULL,
ADD COLUMN hidden_template_instructions TEXT,
ADD COLUMN template_source_id UUID REFERENCES agents(id) ON DELETE SET NULL;

-- 4. Add industry_id to organizations table
ALTER TABLE organizations 
ADD COLUMN industry_id UUID REFERENCES industries(id) ON DELETE SET NULL;

-- 5. Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_agents_industry_id ON agents(industry_id);
CREATE INDEX IF NOT EXISTS idx_agents_template_source ON agents(template_source_id);
CREATE INDEX IF NOT EXISTS idx_organizations_industry_id ON organizations(industry_id);

-- 6. Add comments for documentation
COMMENT ON COLUMN agents.industry_id IS 'Reference to the industry this agent belongs to';
COMMENT ON COLUMN agents.hidden_template_instructions IS 'Admin-only instructions not visible to users but used by AI';
COMMENT ON COLUMN agents.template_source_id IS 'Reference to the original template this agent was created from';
COMMENT ON COLUMN organizations.industry_id IS 'Primary industry for the organization';

-- 7. Clear existing industries and populate with new standardized list
TRUNCATE industries;

-- 8. Insert the 10 standardized industries
INSERT INTO industries (id, name, description, emoji, created_at, updated_at) VALUES 
(gen_random_uuid(), 'real_estate', 'Real Estate industry', '🏠', NOW(), NOW()),
(gen_random_uuid(), 'coaching', 'Coaching and Personal Development', '🎯', NOW(), NOW()),
(gen_random_uuid(), 'consulting', 'Business Consulting', '💼', NOW(), NOW()),
(gen_random_uuid(), 'software', 'Software and Technology', '💻', NOW(), NOW()),
(gen_random_uuid(), 'financial_services', 'Financial Services', '💰', NOW(), NOW()),
(gen_random_uuid(), 'healthcare', 'Healthcare and Medical', '🩺', NOW(), NOW()),
(gen_random_uuid(), 'education', 'Education and Training', '🎓', NOW(), NOW()),
(gen_random_uuid(), 'legal', 'Legal Services', '⚖️', NOW(), NOW()),
(gen_random_uuid(), 'hospitality', 'Hospitality and Tourism', '🏨', NOW(), NOW()),
(gen_random_uuid(), 'other', 'Other Industries', '🔍', NOW(), NOW());

-- 9. Set all existing agent templates to 'other' industry for now
UPDATE agents 
SET industry_id = (SELECT id FROM industries WHERE name = 'other')
WHERE is_template = true;

-- 10. Migration note: category column kept for now for rollback safety
-- Will be removed in a future migration after testing 