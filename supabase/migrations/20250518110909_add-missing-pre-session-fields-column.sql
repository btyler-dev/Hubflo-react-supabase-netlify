-- Check if pre_session_fields column exists in agent_chat_users table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'agent_chat_users'
        AND column_name = 'pre_session_fields'
    ) THEN
        -- Add pre_session_fields JSONB column with default empty object
        ALTER TABLE public.agent_chat_users
        ADD COLUMN pre_session_fields JSONB DEFAULT '{}'::jsonb;
        
        -- Add comment to describe the column
        COMMENT ON COLUMN public.agent_chat_users.pre_session_fields IS 'JSON object storing pre-session form field values';
    ELSE
        -- If the column exists but is NULL for existing records, update them with default values
        UPDATE public.agent_chat_users
        SET pre_session_fields = '{}'::jsonb
        WHERE pre_session_fields IS NULL;
    END IF;
END
$$; 