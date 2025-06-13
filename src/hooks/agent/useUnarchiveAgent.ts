import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { unarchiveAgent } from "@/services/templateService";

export const useUnarchiveAgent = () => {
  const [isUnarchiving, setIsUnarchiving] = useState(false);
  const [planLimitModalOpen, setPlanLimitModalOpen] = useState(false);
  const { organization } = useAuth();
  const { toast } = useToast();

  const unarchive = async (agentId: string) => {
    if (isUnarchiving) return false;
    
    if (!organization?.id) {
      toast({
        variant: "destructive",
        title: "Organization required",
        description: "No organization found for unarchiving agent",
      });
      return false;
    }

    setIsUnarchiving(true);
    try {
      const { error } = await unarchiveAgent(agentId, organization.id);
      
      if (error === "plan_limit_reached") {
        setPlanLimitModalOpen(true);
        return "plan_limit_reached";
      }

      if (error) {
        throw error;
      }

      toast({
        title: "Agent unarchived",
        description: "The agent has been unarchived successfully",
      });

      return true;
    } catch (error: any) {
      console.error("Error unarchiving agent:", error);
      toast({
        variant: "destructive",
        title: "Failed to unarchive agent",
        description: error.message || "An unexpected error occurred",
      });
      return false;
    } finally {
      setIsUnarchiving(false);
    }
  };

  return { unarchive, isUnarchiving, planLimitModalOpen, setPlanLimitModalOpen };
}; 