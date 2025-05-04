-- Add notification_webhook_url column to agents table
ALTER TABLE agents 
ADD COLUMN IF NOT EXISTS notification_webhook_url TEXT;

-- Add comment to the column
COMMENT ON COLUMN agents.notification_webhook_url IS 'Webhook URL for receiving notifications when a chat is completed'; 