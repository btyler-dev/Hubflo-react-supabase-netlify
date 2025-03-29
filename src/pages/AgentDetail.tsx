
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import MainLayout from "@/components/layout/MainLayout";
import AgentDetailHeader from "@/components/agent/detail/AgentDetailHeader";
import AgentDetailSkeleton from "@/components/agent/detail/AgentDetailSkeleton";
import AgentSettingsTab from "@/components/agent/tabs/AgentSettingsTab";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import AgentPublishDropdown from "@/components/agent/detail/AgentPublishDropdown";
import AgentActivationToggle from "@/components/agent/detail/AgentActivationToggle";

const AgentDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { organization } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const fetchAgent = async () => {
      if (!id) return;

      try {
        const { data, error } = await supabase
          .from("agents")
          .select("*")
          .eq("id", id)
          .single();

        if (error) throw error;
        setAgent(data);
      } catch (error: any) {
        console.error("Error fetching agent:", error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAgent();
  }, [id]);

  const updateAgent = async (data: Partial<any>): Promise<boolean> => {
    if (!id) return false;
    
    try {
      const { error } = await supabase
        .from("agents")
        .update(data)
        .eq("id", id);
      
      if (error) throw error;
      
      setAgent(prev => ({ ...prev, ...data }));
      
      toast({
        title: "Success",
        description: "Agent updated successfully",
      });
      
      return true;
    } catch (error: any) {
      console.error("Error updating agent:", error);
      
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update agent",
      });
      
      return false;
    }
  };

  if (loading) {
    return <AgentDetailSkeleton />;
  }

  if (error || !agent) {
    return (
      <MainLayout>
        <div className="px-6 py-6 w-full">
          <AgentDetailHeader 
            agent={{}} 
            error={error} 
          />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="px-6 py-6 w-full">
        <div className="flex justify-between items-center mb-6">
          <AgentDetailHeader 
            agent={agent} 
            updateAgent={updateAgent}
          />
          <div className="flex items-center gap-2">
            <AgentActivationToggle
              agent={agent}
              updateAgent={updateAgent}
            />
            <AgentPublishDropdown
              agent={agent}
              updateAgent={updateAgent}
            />
          </div>
        </div>

        <div className="flex gap-6 h-[calc(100vh-180px)]">
          {/* Left column - Settings */}
          <div className="w-2/5 overflow-y-auto pr-2">
            <p className="text-sm text-muted-foreground mb-4">
              Configure your agent's settings, persona, and behavior.
            </p>
            <AgentSettingsTab agent={agent} updateAgent={updateAgent} />
          </div>
          
          {/* Right column - Preview */}
          <div className="w-3/5 bg-muted rounded-lg h-full">
            <p className="text-sm text-muted-foreground m-4">
              See how your agent will appear to end users and test its functionality.
            </p>
            <div className="h-[calc(100%-40px)]">
              <AgentPreviewTab agent={agent} organization={organization} />
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default AgentDetail;
