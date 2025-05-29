-- Test migration for robust validation system
-- This migration creates a simple test table to verify our validation works

CREATE TABLE IF NOT EXISTS test_validation_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_field TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add a comment to the table
COMMENT ON TABLE test_validation_table IS 'Test table for validating robust migration checks';

-- Create an index
CREATE INDEX IF NOT EXISTS idx_test_validation_table_created_at 
ON test_validation_table(created_at);
