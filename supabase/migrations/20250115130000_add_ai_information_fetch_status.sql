-- Add AI information fetch status tracking to organizations table
ALTER TABLE organizations ADD COLUMN ai_information_fetch_status TEXT DEFAULT NULL;

-- Add a comment explaining the field
COMMENT ON COLUMN organizations.ai_information_fetch_status IS 'Tracks the status of AI-powered information fetching: NULL (not attempted), SUCCESS, ERROR'; 