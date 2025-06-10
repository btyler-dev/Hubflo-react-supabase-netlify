-- Add employees_count field to organizations table for Brand Fetch integration
-- This will store the employee count data from Brand Fetch API
-- Brand Fetch returns enum values: 1, 2, 11, 51, 201, 501, 1001, 5001, 10001
-- representing ranges like "1 employee", "2-10 employees", etc.

ALTER TABLE organizations 
ADD COLUMN employees_count INTEGER;

COMMENT ON COLUMN organizations.employees_count IS 'Number of employees from Brand Fetch API (enum values: 1, 2, 11, 51, 201, 501, 1001, 5001, 10001)'; 