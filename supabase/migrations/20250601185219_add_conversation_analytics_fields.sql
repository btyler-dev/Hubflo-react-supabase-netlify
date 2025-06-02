-- Add conversation analytics fields to conversations table
-- All fields are nullable to support cases where extraction fails or data is not available

ALTER TABLE conversations 
ADD COLUMN priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'urgent') OR priority IS NULL),
ADD COLUMN next_step TEXT,
ADD COLUMN intent TEXT,
ADD COLUMN summary TEXT,
ADD COLUMN tags TEXT[] DEFAULT '{}',
ADD COLUMN relevance TEXT CHECK (relevance IN ('low', 'medium', 'high') OR relevance IS NULL),
ADD COLUMN sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative', 'unknown') OR sentiment IS NULL),
ADD COLUMN user_type TEXT CHECK (user_type IN ('lead', 'client', 'unknown') OR user_type IS NULL),
ADD COLUMN estimated_time_saved INTEGER CHECK (estimated_time_saved >= 0 AND estimated_time_saved <= 1440 OR estimated_time_saved IS NULL);

-- Add extraction tracking fields
ALTER TABLE conversations
ADD COLUMN form_extraction_success BOOLEAN DEFAULT FALSE,
ADD COLUMN form_extraction_error TEXT,
ADD COLUMN analytics_extraction_success BOOLEAN DEFAULT FALSE,
ADD COLUMN analytics_extraction_error TEXT;

-- Create index for common filtering queries
CREATE INDEX IF NOT EXISTS idx_conversations_priority ON conversations(priority) WHERE priority IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_conversations_sentiment ON conversations(sentiment) WHERE sentiment IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_conversations_user_type ON conversations(user_type) WHERE user_type IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_conversations_relevance ON conversations(relevance) WHERE relevance IS NOT NULL;

-- Create index for tags array queries
CREATE INDEX IF NOT EXISTS idx_conversations_tags ON conversations USING GIN(tags) WHERE array_length(tags, 1) > 0;

-- Optional: Create extraction_metrics table for monitoring (if it doesn't exist)
CREATE TABLE IF NOT EXISTS extraction_metrics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  form_extraction_success BOOLEAN NOT NULL,
  analytics_extraction_success BOOLEAN NOT NULL,
  form_fields_count INTEGER NOT NULL DEFAULT 0,
  tags_count INTEGER NOT NULL DEFAULT 0,
  has_priority BOOLEAN NOT NULL DEFAULT FALSE,
  has_summary BOOLEAN NOT NULL DEFAULT FALSE,
  extraction_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for metrics queries
CREATE INDEX IF NOT EXISTS idx_extraction_metrics_conversation_id ON extraction_metrics(conversation_id);
CREATE INDEX IF NOT EXISTS idx_extraction_metrics_timestamp ON extraction_metrics(extraction_timestamp);

-- Add comment for documentation
COMMENT ON COLUMN conversations.priority IS 'Business priority level: urgent, high, medium, low';
COMMENT ON COLUMN conversations.next_step IS 'Recommended next action or follow-up';
COMMENT ON COLUMN conversations.intent IS 'Primary user intent or goal';
COMMENT ON COLUMN conversations.summary IS 'AI-generated conversation summary';
COMMENT ON COLUMN conversations.tags IS 'Array of relevant categorization tags';
COMMENT ON COLUMN conversations.relevance IS 'Business relevance level: high, medium, low';
COMMENT ON COLUMN conversations.sentiment IS 'Overall conversation sentiment';
COMMENT ON COLUMN conversations.user_type IS 'User classification: lead, client, unknown';
COMMENT ON COLUMN conversations.estimated_time_saved IS 'Estimated time saved in minutes through automation';
