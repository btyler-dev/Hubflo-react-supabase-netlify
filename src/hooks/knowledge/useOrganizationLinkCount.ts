import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export const useOrganizationLinkCount = () => {
  const [count, setCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const { organization } = useAuth();

  const fetchLinkCount = useCallback(async () => {
    if (!organization?.id) {
      setIsLoading(false);
      return;
    }

    try {
      const { count: linkCount, error } = await supabase
        .from("knowledge_items")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organization.id)
        .eq("type", "link")
        .is("agent_id", null); // Only organization-level items

      if (error) {
        console.error("Error fetching organization link count:", error);
      } else {
        setCount(linkCount || 0);
      }
    } catch (err) {
      console.error("Error in useOrganizationLinkCount:", err);
    } finally {
      setIsLoading(false);
    }
  }, [organization?.id]);

  useEffect(() => {
    fetchLinkCount();
  }, [fetchLinkCount]);

  const refetch = useCallback(() => {
    setIsLoading(true);
    fetchLinkCount();
  }, [fetchLinkCount]);

  return { count, isLoading, refetch };
}; 