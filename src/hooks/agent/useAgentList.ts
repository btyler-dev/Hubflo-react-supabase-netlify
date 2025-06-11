import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface Agent {
  id: string;
  title: string;
  agent_name: string | null;
  description: string | null;
  organization_id: string;
  created_at: string;
  is_active: boolean;
  avatar_url: string | null;
}

export const useAgentList = () => {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { organization } = useAuth();
  const { toast } = useToast();

  const fetchAgents = useCallback(async () => {
    if (!organization?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from("agents")
        .select("*")
        .eq("organization_id", organization.id)
        .order("title", { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      setAgents(data as Agent[]);
    } catch (err: any) {
      setError(err.message || "Failed to fetch agents");
      toast({
        variant: "destructive",
        title: "Error fetching agents",
        description: err.message || "An unexpected error occurred",
      });
    } finally {
      setIsLoading(false);
    }
  }, [organization?.id, toast]);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  return { agents, isLoading, error, refetch: fetchAgents };
};
