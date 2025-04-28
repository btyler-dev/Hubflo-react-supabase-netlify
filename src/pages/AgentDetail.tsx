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
import AgentChatHistoryTab from "@/components/agent/tabs/AgentChatHistoryTab";
import { Button } from "@/components/ui/button";
import { Share2 } from "lucide-react";
import { copyToClipboard } from "@/lib/utils";
import { clearAllCaches } from "@/services/templateService";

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

      // Clear caches when updating agent
      clearAllCaches();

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

  const handleCopyShareLink = () => {
    if (agent && agent.public_id) {
      const shareLink = `${window.location.origin}/chat/${agent.public_id}`;
      copyToClipboard(shareLink);

      toast({
        title: "Link copied",
        description: "Agent share link copied to clipboard",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Cannot share",
        description: "This agent doesn't have a public ID yet. Publish it first.",
      });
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

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  const renderActionButtons = () => (
    <>
      <AgentActivationToggle
        agent={agent}
        updateAgent={updateAgent}
      />
      <Button
        variant="outline"
        size="sm"
        onClick={handleCopyShareLink}
      >
        <Share2 className="h-4 w-4 mr-2" />
        Share
      </Button>
    </>
  );

  return (
    <MainLayout>
      <div className="w-full flex flex-col flex-1 h-[calc(100vh-65px)] bg-white">
        <AgentDetailHeader
          agent={agent}
          updateAgent={updateAgent}
          actions={renderActionButtons()}
        >
          <AgentDetailTabs activeTab={activeTab} onTabChange={handleTabChange} agentId={agent.id} />
        </AgentDetailHeader>

        <div className="flex-1 overflow-auto px-8 py-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col h-full">
            <TabsContent value="settings" className="h-full w-full mt-0">
              <AgentSettingsTab agent={agent} updateAgent={updateAgent} />
            </TabsContent>

            <TabsContent value="preview" className="h-full w-full mt-0">
              <div className="rounded-lg h-full w-full">
                <AgentPreviewTab agent={agent} organization={organization} />
              </div>
            </TabsContent>

            <TabsContent value="form" className="h-full w-full mt-0">
              <AgentFormFieldsTab agent={agent} />
            </TabsContent>

            <TabsContent value="conversations" className="h-full w-full mt-0">
              <AgentChatHistoryTab agent={agent} />
            </TabsContent>

            <TabsContent value="publish" className="h-full w-full mt-0">
              <AgentPublishTab agent={agent} updateAgent={updateAgent} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </MainLayout>
  );
};

export default AgentDetail;
