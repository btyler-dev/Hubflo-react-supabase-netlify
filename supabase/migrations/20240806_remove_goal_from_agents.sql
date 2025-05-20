-- Remove the goal column from agents table
-- The goal field is not being used in the application

ALTER TABLE public.agents
DROP COLUMN IF EXISTS goal;

-- Add a comment to document the change
COMMENT ON TABLE public.agents IS 'Removed goal column as it was not being used'; 