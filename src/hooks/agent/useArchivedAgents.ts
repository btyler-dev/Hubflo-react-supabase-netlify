import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { fetchArchivedAgents } from "@/services/templateService";

export interface ArchivedAgent {
  id: string;
  title: string;
  agent_name?: string;
  description: string | null;
  organization_id: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  avatar_url: string | null;
  archived: boolean;
}

export const useArchivedAgents = () => {
  const [archivedAgents, setArchivedAgents] = useState<ArchivedAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { organization } = useAuth();
  const { toast } = useToast();

  const fetchAgents = useCallback(async () => {
    if (!organization?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await fetchArchivedAgents(organization.id);

      if (fetchError) {
        throw fetchError;
      }

      setArchivedAgents(data as ArchivedAgent[]);
    } catch (err: any) {
      setError(err.message || "Failed to fetch archived agents");
      toast({
        variant: "destructive",
        title: "Error fetching archived agents",
        description: err.message || "An unexpected error occurred",
      });
    } finally {
      setIsLoading(false);
    }
  }, [organization?.id, toast]);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  return { archivedAgents, isLoading, error, refetch: fetchAgents };
}; 