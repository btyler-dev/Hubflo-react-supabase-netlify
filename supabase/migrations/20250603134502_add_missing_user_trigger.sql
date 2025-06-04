-- Add missing trigger to automatically create user profile on signup
-- This trigger should have been present to call handle_new_user() function
-- Safe for all environments: local, production, and other developers

-- Check if trigger already exists, if not create it
DO $$
BEGIN
    -- Only create trigger if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger t 
        JOIN pg_class c ON t.tgrelid = c.oid 
        JOIN pg_namespace n ON c.relnamespace = n.oid 
        WHERE t.tgname = 'on_auth_user_created' 
        AND n.nspname = 'auth' 
        AND c.relname = 'users'
        AND NOT t.tgisinternal
    ) THEN
        -- Create trigger on auth.users table to execute after user creation
        CREATE TRIGGER on_auth_user_created
            AFTER INSERT ON auth.users
            FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
        
        RAISE NOTICE 'Created missing trigger: on_auth_user_created';
    ELSE
        RAISE NOTICE 'Trigger on_auth_user_created already exists, skipping creation';
    END IF;
END $$;
