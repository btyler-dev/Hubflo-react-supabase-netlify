
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useAdminStatus() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function checkAdminStatus() {
      try {
        setIsLoading(true);
        const { data, error } = await supabase.rpc('is_super_admin');
        
        if (error) {
          throw error;
        }
        
        setIsAdmin(data);
      } catch (err: any) {
        console.error("Error checking admin status:", err);
        setError(err);
        setIsAdmin(false);
      } finally {
        setIsLoading(false);
      }
    }
    
    checkAdminStatus();
  }, []);

  return { isAdmin, isLoading, error };
}
