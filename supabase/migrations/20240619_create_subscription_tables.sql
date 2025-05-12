-- Create plans table
CREATE TABLE IF NOT EXISTS plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    stripe_price_id VARCHAR(255) NOT NULL,
    stripe_product_id VARCHAR(255) NOT NULL,
    monthly_price DECIMAL(10,2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create plan_features table
CREATE TABLE IF NOT EXISTS plan_features (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    max_active_agents INTEGER,
    max_conversations_per_month INTEGER,
    max_knowledge_items INTEGER,
    max_files INTEGER,
    max_storage_mb INTEGER,
    can_human_escalation BOOLEAN DEFAULT false,
    can_web_search BOOLEAN DEFAULT false,
    can_collect_files BOOLEAN DEFAULT false,
    can_collect_phone BOOLEAN DEFAULT false,
    can_multi_language BOOLEAN DEFAULT false,
    can_remove_powered_by BOOLEAN DEFAULT false,
    can_custom_domain BOOLEAN DEFAULT false,
    has_custom_onboarding BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add subscription-related columns to organizations table
ALTER TABLE organizations
ADD COLUMN IF NOT EXISTS stripe_customer_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS stripe_subscription_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS subscription_status VARCHAR(50),
ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS plan_id UUID REFERENCES plans(id),
ADD COLUMN IF NOT EXISTS active_agents_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS conversations_this_month INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS conversations_reset_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS knowledge_items_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS files_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS storage_usage_mb INTEGER DEFAULT 0;

-- Insert default plans
INSERT INTO plans (name, stripe_price_id, stripe_product_id, monthly_price, description, is_active) VALUES
    ('Starter', 'price_starter', 'prod_starter', 69.00, 'Perfect for small businesses just getting started with AI agents', true),
    ('Pro', 'price_pro', 'prod_pro', 129.00, 'Ideal for growing businesses with moderate customer interaction needs', true),
    ('Business', 'price_business', 'prod_business', 259.00, 'For established businesses with significant customer support needs', true),
    ('Business+', 'price_business_plus', 'prod_business_plus', 499.00, 'Enterprise-grade solution for large organizations', true);

-- Insert plan features
WITH plan_ids AS (
    SELECT id, name FROM plans
)
INSERT INTO plan_features (
    plan_id,
    max_active_agents,
    max_conversations_per_month,
    max_knowledge_items,
    max_files,
    max_storage_mb,
    can_human_escalation,
    can_web_search,
    can_collect_files,
    can_collect_phone,
    can_multi_language,
    can_remove_powered_by,
    can_custom_domain,
    has_custom_onboarding
) VALUES
    -- Starter Plan
    ((SELECT id FROM plan_ids WHERE name = 'Starter'), 1, 100, 20, 2, 100, false, false, false, false, false, false, false, false),
    -- Pro Plan
    ((SELECT id FROM plan_ids WHERE name = 'Pro'), 3, 300, 40, 4, 500, true, true, true, false, true, false, false, false),
    -- Business Plan
    ((SELECT id FROM plan_ids WHERE name = 'Business'), 5, 600, 80, 8, 1000, true, true, true, true, true, true, true, false),
    -- Business+ Plan
    ((SELECT id FROM plan_ids WHERE name = 'Business+'), NULL, 2000, NULL, NULL, 3000, true, true, true, true, true, true, true, true);

-- Create function to update subscription status
CREATE OR REPLACE FUNCTION update_subscription_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the updated_at timestamp
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for subscription status updates
CREATE TRIGGER update_subscription_status_trigger
    BEFORE UPDATE ON organizations
    FOR EACH ROW
    EXECUTE FUNCTION update_subscription_status();

-- Create function to reset monthly conversation count
CREATE OR REPLACE FUNCTION reset_monthly_conversations()
RETURNS void AS $$
BEGIN
    UPDATE organizations
    SET conversations_this_month = 0,
        conversations_reset_date = timezone('utc'::text, now())
    WHERE conversations_reset_date < date_trunc('month', timezone('utc'::text, now()));
END;
$$ LANGUAGE plpgsql;

-- Create a cron job to reset monthly conversations (runs at midnight UTC on the 1st of each month)
SELECT cron.schedule(
    'reset-monthly-conversations',
    '0 0 1 * *',  -- At midnight on the 1st of each month
    $$SELECT reset_monthly_conversations()$$
); 