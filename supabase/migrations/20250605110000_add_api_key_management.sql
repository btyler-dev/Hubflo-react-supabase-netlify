-- API Key Management System Migration
-- Creates secure API key storage and management for organization integrations

-- Create API keys table
CREATE TABLE IF NOT EXISTS public.api_keys (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name text NOT NULL DEFAULT 'Default API Key',
    key_hash text NOT NULL UNIQUE, -- SHA-256 hash of the actual API key
    key_prefix text NOT NULL, -- Display version: "fa_live_abc123..."
    permissions jsonb DEFAULT '{"read": true}'::jsonb, -- Extensible permissions
    is_active boolean DEFAULT true,
    last_used_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    created_by uuid REFERENCES auth.users(id),
    
    -- Constraints
    CONSTRAINT api_keys_name_length CHECK (char_length(name) >= 1 AND char_length(name) <= 100),
    CONSTRAINT api_keys_key_hash_length CHECK (char_length(key_hash) = 64) -- SHA-256 produces 64 char hex
);

-- Create performance indexes
CREATE INDEX idx_api_keys_org_id ON public.api_keys(organization_id);
CREATE INDEX idx_api_keys_hash ON public.api_keys(key_hash);
CREATE INDEX idx_api_keys_active ON public.api_keys(is_active) WHERE is_active = true;
CREATE INDEX idx_api_keys_org_active ON public.api_keys(organization_id, is_active) WHERE is_active = true;

-- Function to generate a new API key for an organization
CREATE OR REPLACE FUNCTION public.generate_api_key(
    org_id uuid, 
    key_name text DEFAULT 'Default API Key'
)
RETURNS TABLE(
    api_key text,
    key_id uuid,
    key_prefix text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_key text;
    computed_key_hash text;
    key_prefix text;
    new_key_id uuid;
    user_org_id uuid;
BEGIN
    -- Set safe search path to prevent object injection attacks
    PERFORM set_config('search_path', 'public, pg_temp', true);
    
    -- Verify user belongs to the organization
    SELECT organization_id INTO user_org_id 
    FROM public.profiles 
    WHERE id = auth.uid();
    
    IF user_org_id IS DISTINCT FROM org_id THEN
        RAISE EXCEPTION 'Access denied: User does not belong to this organization';
    END IF;
    
    -- Generate cryptographically secure API key
    new_key := 'fa_live_' || encode(gen_random_bytes(32), 'hex');
    key_prefix := substring(new_key from 1 for 12) || '...';
    
    -- Create SHA-256 hash for secure storage
    computed_key_hash := encode(digest(new_key, 'sha256'), 'hex');
    
    -- Insert new API key record
    INSERT INTO public.api_keys (
        organization_id, 
        name, 
        key_hash, 
        key_prefix, 
        created_by
    )
    VALUES (org_id, key_name, computed_key_hash, key_prefix, auth.uid())
    RETURNING id INTO new_key_id;
    
    -- Return the unhashed key (only time it's available in plain text)
    RETURN QUERY SELECT new_key, new_key_id, key_prefix;
END;
$$;

-- Function to validate API key and return organization ID
CREATE OR REPLACE FUNCTION public.validate_api_key(api_key text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    computed_key_hash text;
    org_id uuid;
BEGIN
    -- Set safe search path to prevent object injection attacks
    PERFORM set_config('search_path', 'public, pg_temp', true);
    
    -- Return null for invalid input
    IF api_key IS NULL OR api_key = '' THEN
        RETURN NULL;
    END IF;
    
    -- Create hash of provided key
    computed_key_hash := encode(digest(api_key, 'sha256'), 'hex');
    
    -- Find matching active key and get organization ID
    SELECT organization_id INTO org_id
    FROM public.api_keys
    WHERE api_keys.key_hash = computed_key_hash 
      AND is_active = true;
    
    -- Update last_used_at timestamp if key found
    IF org_id IS NOT NULL THEN
        UPDATE public.api_keys 
        SET last_used_at = now(), updated_at = now()
        WHERE api_keys.key_hash = computed_key_hash 
          AND is_active = true;
    END IF;
    
    RETURN org_id;
END;
$$;

-- Function to revoke/deactivate an API key
CREATE OR REPLACE FUNCTION public.revoke_api_key(key_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_org_id uuid;
    key_org_id uuid;
BEGIN
    -- Set safe search path to prevent object injection attacks
    PERFORM set_config('search_path', 'public, pg_temp', true);
    
    -- Get user's organization ID
    SELECT organization_id INTO user_org_id 
    FROM public.profiles 
    WHERE id = auth.uid();
    
    -- Get the API key's organization ID
    SELECT organization_id INTO key_org_id
    FROM public.api_keys
    WHERE id = key_id;
    
    -- Verify user has permission to revoke this key
    IF user_org_id IS NULL OR user_org_id != key_org_id THEN
        RETURN false;
    END IF;
    
    -- Deactivate the API key
    UPDATE public.api_keys 
    SET 
        is_active = false, 
        updated_at = now()
    WHERE id = key_id;
    
    RETURN FOUND;
END;
$$;

-- Function to list organization's API keys (without revealing actual keys)
CREATE OR REPLACE FUNCTION public.get_organization_api_keys(org_id uuid)
RETURNS TABLE(
    id uuid,
    name text,
    key_prefix text,
    is_active boolean,
    last_used_at timestamp with time zone,
    created_at timestamp with time zone,
    permissions jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_org_id uuid;
BEGIN
    -- Set safe search path to prevent object injection attacks
    PERFORM set_config('search_path', 'public, pg_temp', true);
    
    -- Verify user belongs to the organization
    SELECT organization_id INTO user_org_id 
    FROM public.profiles 
    WHERE id = auth.uid();
    
    IF user_org_id IS DISTINCT FROM org_id THEN
        RAISE EXCEPTION 'Access denied: User does not belong to this organization';
    END IF;
    
    -- Return API keys for the organization (excluding sensitive hash)
    RETURN QUERY
    SELECT 
        ak.id,
        ak.name,
        ak.key_prefix,
        ak.is_active,
        ak.last_used_at,
        ak.created_at,
        ak.permissions
    FROM public.api_keys ak
    WHERE ak.organization_id = org_id
    ORDER BY ak.created_at DESC;
END;
$$;

-- Enable Row Level Security
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their organization's API keys
CREATE POLICY "Users can manage organization API keys"
ON public.api_keys
FOR ALL
TO authenticated
USING (
    organization_id IN (
        SELECT organization_id 
        FROM public.profiles 
        WHERE id = auth.uid()
    )
)
WITH CHECK (
    organization_id IN (
        SELECT organization_id 
        FROM public.profiles 
        WHERE id = auth.uid()
    )
);

-- Add trigger for updated_at timestamp
CREATE OR REPLACE TRIGGER update_api_keys_updated_at
    BEFORE UPDATE ON public.api_keys
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Add helpful comments
COMMENT ON TABLE public.api_keys IS 'Secure storage for organization API keys used in external integrations (Zapier, etc.)';
COMMENT ON COLUMN public.api_keys.key_hash IS 'SHA-256 hash of the actual API key for secure storage';
COMMENT ON COLUMN public.api_keys.key_prefix IS 'Truncated key for display purposes (e.g., "fa_live_abc123...")';
COMMENT ON COLUMN public.api_keys.permissions IS 'JSON object defining key permissions for future extensibility';
COMMENT ON FUNCTION public.generate_api_key(uuid, text) IS 'Generates a new API key for an organization';
COMMENT ON FUNCTION public.validate_api_key(text) IS 'Validates an API key and returns the associated organization ID';
COMMENT ON FUNCTION public.revoke_api_key(uuid) IS 'Deactivates an API key';
COMMENT ON FUNCTION public.get_organization_api_keys(uuid) IS 'Lists all API keys for an organization (secure view)'; 