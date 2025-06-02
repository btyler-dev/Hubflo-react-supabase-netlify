-- Create RPC function for transactional link content updates
-- This prevents data corruption from partial updates (P0 fix)

CREATE OR REPLACE FUNCTION update_link_content_transactional(
  link_id UUID,
  new_content TEXT,
  updated_timestamp TIMESTAMP WITH TIME ZONE
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Start transaction block with proper error handling
  BEGIN
    -- Verify the link exists and is of type 'link'
    IF NOT EXISTS (
      SELECT 1 FROM knowledge_items 
      WHERE id = link_id AND type = 'link'
    ) THEN
      RAISE EXCEPTION 'Link with ID % not found or is not a link type', link_id;
    END IF;
    
    -- Update the content and timestamp atomically
    UPDATE knowledge_items 
    SET 
      content = new_content,
      updated_at = updated_timestamp,
      ai_processed = TRUE  -- Mark as processed since we have content
    WHERE id = link_id AND type = 'link';
    
    -- Verify the update was successful
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Failed to update link content for ID %', link_id;
    END IF;
    
    -- Log the successful update
    RAISE NOTICE 'Successfully updated link content for ID %', link_id;
    
  EXCEPTION
    WHEN OTHERS THEN
      -- Log the error and re-raise
      RAISE NOTICE 'Error updating link content for ID %: %', link_id, SQLERRM;
      RAISE;
  END;
END;
$$;

-- Grant execute permission to service role
GRANT EXECUTE ON FUNCTION update_link_content_transactional(UUID, TEXT, TIMESTAMP WITH TIME ZONE) TO service_role;
