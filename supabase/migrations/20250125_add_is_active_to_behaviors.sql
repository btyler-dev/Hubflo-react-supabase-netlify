-- ============================================================================
-- Migration: Add is_active column to behaviors table
-- Date: 2025-01-25
-- Description: Add is_active boolean column to behaviors table for enabling/disabling behaviors
-- ============================================================================

-- Add is_active column to behaviors table
ALTER TABLE behaviors ADD COLUMN is_active BOOLEAN DEFAULT true;

-- Update existing behaviors to be active by default
UPDATE behaviors SET is_active = true WHERE is_active IS NULL;

-- Add index for better performance when filtering active behaviors
CREATE INDEX IF NOT EXISTS idx_behaviors_is_active ON behaviors(is_active);

-- Add comment for documentation
COMMENT ON COLUMN behaviors.is_active IS 'Whether this behavior is active and should be used by the agent'; 