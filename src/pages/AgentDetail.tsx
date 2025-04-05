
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
import AgentFormFieldsTab from "@/components/agent/tabs/AgentFormFieldsTab";
import AgentPublishTab from "@/components/agent/tabs/AgentPublishTab";
import AgentActivationToggle from "@/components/agent/detail/AgentActivationToggle";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import AgentDetailTabs from "@/components/agent/detail/AgentDetailTabs";

const AgentDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("settings");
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
        <div className="px-8 py-8 w-full">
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
      <div className="px-8 py-8 w-full">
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
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <AgentDetailTabs activeTab={activeTab} />
          
          <div className="h-[calc(100vh-220px)]">
            <TabsContent value="settings" className="h-full w-full">
              <div className="w-full overflow-y-auto pr-2">
                <AgentSettingsTab agent={agent} updateAgent={updateAgent} />
              </div>
            </TabsContent>
            
            <TabsContent value="preview" className="h-full w-full">
              <div className="bg-white rounded-lg h-full w-full">
                <AgentPreviewTab agent={agent} organization={organization} />
              </div>
            </TabsContent>
            
            <TabsContent value="form" className="h-full w-full">
              <div className="w-full overflow-y-auto pr-2">
                <AgentFormFieldsTab agent={agent} />
              </div>
            </TabsContent>
            
            <TabsContent value="publish" className="h-full w-full">
              <div className="w-full h-full">
                <AgentPublishTab agent={agent} updateAgent={updateAgent} />
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default AgentDetail;
