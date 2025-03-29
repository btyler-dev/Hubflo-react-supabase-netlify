
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Tabs } from "@/components/ui/tabs";
import AgentSettingsTab from "@/components/agent/tabs/AgentSettingsTab";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import AgentKnowledgeTab from "@/components/agent/tabs/AgentKnowledgeTab";
import AgentChatHistoryTab from "@/components/agent/tabs/AgentChatHistoryTab";
import AgentUsageStatsTab from "@/components/agent/tabs/AgentUsageStatsTab";
import AgentPublishTab from "@/components/agent/tabs/AgentPublishTab";
import { useToast } from "@/hooks/use-toast";
import MainLayout from "@/components/layout/MainLayout";
import AgentDetailHeader from "@/components/agent/detail/AgentDetailHeader";
import AgentDetailTabs from "@/components/agent/detail/AgentDetailTabs";
import AgentDetailSkeleton from "@/components/agent/detail/AgentDetailSkeleton";
import AgentTabContent from "@/components/agent/detail/AgentTabContent";

const AgentDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("settings");
  const [isFullWidth, setIsFullWidth] = useState(false);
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
      
      // Update local state with new data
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
            isFullWidth={false} 
            toggleWidth={() => {}} 
            error={error} 
          />
        </div>
      </MainLayout>
    );
  }

  const toggleWidth = () => {
    setIsFullWidth(!isFullWidth);
  };

  const tabDescriptions = {
    settings: "Configure your agent's settings, persona, and behavior.",
    preview: "See how your agent will appear to end users and test its functionality.",
    knowledge: "Upload documents and manage your agent's knowledge base.",
    "chat-history": "View past conversations with your agent.",
    "usage-stats": "Track metrics and analytics for your agent.",
    publish: "Publish your agent and make it available to users."
  };

  return (
    <MainLayout>
      <div className="space-y-6 px-6 py-6 w-full">
        <AgentDetailHeader 
          agent={agent} 
          isFullWidth={isFullWidth} 
          toggleWidth={toggleWidth} 
        />

        <Tabs
          defaultValue={activeTab}
          className="w-full"
          onValueChange={setActiveTab}
        >
          <AgentDetailTabs activeTab={activeTab} />

          <AgentTabContent 
            value="settings" 
            isFullWidth={true} 
            description={tabDescriptions.settings}
          >
            <AgentSettingsTab agent={agent} updateAgent={updateAgent} />
          </AgentTabContent>

          <AgentTabContent 
            value="preview" 
            description={tabDescriptions.preview}
            isFullWidth={true}
          >
            <AgentPreviewTab agent={agent} organization={organization} />
          </AgentTabContent>

          <AgentTabContent 
            value="knowledge" 
            isFullWidth={true} 
            description={tabDescriptions.knowledge}
          >
            <AgentKnowledgeTab agent={agent} updateAgent={updateAgent} />
          </AgentTabContent>

          <AgentTabContent 
            value="chat-history" 
            isFullWidth={true} 
            description={tabDescriptions["chat-history"]}
          >
            <AgentChatHistoryTab agent={agent} />
          </AgentTabContent>

          <AgentTabContent 
            value="usage-stats" 
            isFullWidth={true} 
            description={tabDescriptions["usage-stats"]}
          >
            <AgentUsageStatsTab agent={agent} />
          </AgentTabContent>

          <AgentTabContent 
            value="publish" 
            isFullWidth={true} 
            description={tabDescriptions.publish}
          >
            <AgentPublishTab agent={agent} updateAgent={updateAgent} />
          </AgentTabContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default AgentDetail;
