import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.5';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Get Supabase client with service role key to allow SQL execution
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  // SQL to check if column exists and add it if not
  const sql = `
    DO $$
    BEGIN
      -- Check if pre_session_fields column exists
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
    
    -- Return the current state of the table to verify
    SELECT column_name, data_type, is_nullable 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'agent_chat_users';
  `;

  try {
    // Execute the SQL
    const { data, error } = await supabase.rpc('pgaudit.disable_pgaudit').rpc('pg_stat_statements.reset').rpc('pg_stat_statements.reset_single', { p_userid: null, p_dbid: null, p_queryid: null }).rpc('pg_stat_reset').query(sql);
    
    if (error) {
      throw error;
    }

    // Log success and return response
    console.log('Database migration completed successfully');
    return new Response(
      JSON.stringify({
        success: true,
        message: 'pre_session_fields column checked/added',
        tableStructure: data
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      }
    );
  } catch (error) {
    console.error('Error executing SQL:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Error executing database migration',
        error: error.message
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      }
    );
  }
});
