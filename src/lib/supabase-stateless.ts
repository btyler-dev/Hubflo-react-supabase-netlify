import { createClient } from "@supabase/supabase-js";

export const supabaseStateless = createClient(
  import.meta.env.VITE_SUPABASE_URL!,
  import.meta.env.VITE_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: false, // nothing hits localStorage
      autoRefreshToken: false,
      detectSessionInUrl: false, // you will parse tokens manually
    },
  },
);
