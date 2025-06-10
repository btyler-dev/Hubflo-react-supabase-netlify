-- Add auto-crawl triggers for subscription activation and knowledge item creation

-- =============================================================================
-- TRIGGER 1: Auto-create knowledge item when subscription is activated
-- =============================================================================

-- Function to create knowledge item from organization website
CREATE OR REPLACE FUNCTION auto_create_website_knowledge_item()
RETURNS trigger AS $$
BEGIN
  -- Only proceed if subscription status changed to 'active' and website exists
  IF NEW.subscription_status = 'active' 
     AND (OLD.subscription_status IS NULL OR OLD.subscription_status != 'active')
     AND NEW.website IS NOT NULL 
     AND NEW.website != '' THEN
    
    -- Insert knowledge item for organization website
    INSERT INTO knowledge_items (
      organization_id,
      title,
      description,
      type,
      url,
      is_active,
      created_by,
      agent_id
    ) VALUES (
      NEW.id,
      COALESCE(NEW.name || ' Website', 'Company Website'),
      'Automatically added company website for AI training',
      'link',
      NEW.website,
      true,
      NEW.created_by,
      NULL  -- Organization-level knowledge item
    );
    
    -- Log the creation
    RAISE NOTICE 'Auto-created knowledge item for organization % with website %', NEW.id, NEW.website;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on organizations table
DROP TRIGGER IF EXISTS trigger_auto_create_website_knowledge_item ON organizations;
CREATE TRIGGER trigger_auto_create_website_knowledge_item
  AFTER UPDATE ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_website_knowledge_item();

-- =============================================================================
-- TRIGGER 2: Auto-crawl when link-type knowledge item is created
-- =============================================================================

-- Function to trigger crawling for new link knowledge items
CREATE OR REPLACE FUNCTION auto_crawl_link_knowledge_item()
RETURNS trigger AS $$
DECLARE
  crawl_response TEXT;
BEGIN
  -- Only proceed for active link-type knowledge items with URLs
  IF NEW.type = 'link' 
     AND NEW.is_active = true 
     AND NEW.url IS NOT NULL 
     AND NEW.url != '' THEN
    
    -- Call the firecrawl-crawl edge function
    SELECT net.http_post(
      url := current_setting('app.settings.supabase_url') || '/functions/v1/firecrawl-crawl',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.supabase_service_role_key')
      ),
      body := jsonb_build_object(
        'url', NEW.url,
        'linkId', NEW.id::text,
        'organizationId', NEW.organization_id::text,
        'agentId', COALESCE(NEW.agent_id::text, null),
        'limit', 50,
        'scrapeOptions', jsonb_build_object(
          'formats', jsonb_build_array('markdown'),
          'onlyMainContent', true
        )
      )
    ) INTO crawl_response;
    
    -- Log the crawl initiation
    RAISE NOTICE 'Auto-initiated crawl for knowledge item % (URL: %)', NEW.id, NEW.url;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on knowledge_items table
DROP TRIGGER IF EXISTS trigger_auto_crawl_link_knowledge_item ON knowledge_items;
CREATE TRIGGER trigger_auto_crawl_link_knowledge_item
  AFTER INSERT ON knowledge_items
  FOR EACH ROW
  EXECUTE FUNCTION auto_crawl_link_knowledge_item();

-- =============================================================================
-- SECURITY: Grant necessary permissions
-- =============================================================================

-- Allow authenticated users to read and update their organization's subscription status
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON organizations TO authenticated;
GRANT SELECT, INSERT ON knowledge_items TO authenticated;

-- =============================================================================
-- CONFIGURATION: Set up required settings for HTTP calls
-- =============================================================================

-- Enable the http extension if not already enabled
CREATE EXTENSION IF NOT EXISTS http;

-- Set configuration for local development (these will be overridden in production)
-- For local development, use the local Supabase instance
ALTER DATABASE postgres SET app.settings.supabase_url = 'http://localhost:54321';
ALTER DATABASE postgres SET app.settings.supabase_service_role_key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

-- Note: In production, these settings should be configured via:
-- 1. Supabase Dashboard > Settings > Database > Database settings
-- 2. Set custom database configuration:
--    - app.settings.supabase_url = 'https://gvaimfxjrywshlnkxrbi.supabase.co'
--    - app.settings.supabase_service_role_key = '[your-service-role-key]'

-- For security, the service role key should be set via environment variables in production
-- and not stored in migration files
