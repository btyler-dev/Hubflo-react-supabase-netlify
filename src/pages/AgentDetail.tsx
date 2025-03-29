
import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { PanelLeftClose, PanelLeftOpen, Loader2 } from "lucide-react";
import AgentSettingsTab from "@/components/agent/tabs/AgentSettingsTab";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import AgentKnowledgeTab from "@/components/agent/tabs/AgentKnowledgeTab";
import AgentChatHistoryTab from "@/components/agent/tabs/AgentChatHistoryTab";
import AgentUsageStatsTab from "@/components/agent/tabs/AgentUsageStatsTab";
import AgentPublishTab from "@/components/agent/tabs/AgentPublishTab";
import { useToast } from "@/hooks/use-toast";
import MainLayout from "@/components/layout/MainLayout";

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
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MainLayout>
    );
  }

  if (error || !agent) {
    return (
      <MainLayout>
        <div className="text-center p-8">
          <h2 className="text-2xl font-bold mb-4">Error</h2>
          <p className="text-muted-foreground mb-6">{error || "Agent not found"}</p>
          <Button asChild>
            <Link to="/agents">Back to Agents</Link>
          </Button>
        </div>
      </MainLayout>
    );
  }

  const toggleWidth = () => {
    setIsFullWidth(!isFullWidth);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{agent.title}</h1>
            <p className="text-muted-foreground mt-2">{agent.description}</p>
          </div>
          <Button variant="outline" size="icon" onClick={toggleWidth}>
            {isFullWidth ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>

        <Tabs
          defaultValue={activeTab}
          className="w-full"
          onValueChange={setActiveTab}
        >
          <TabsList className="w-full h-auto flex-wrap justify-start border-b rounded-none p-0 mb-4">
            <TabsTrigger
              value="settings"
              className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
            >
              Settings
            </TabsTrigger>
            <TabsTrigger
              value="preview"
              className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
            >
              Preview
            </TabsTrigger>
            <TabsTrigger
              value="knowledge"
              className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
            >
              Knowledge
            </TabsTrigger>
            <TabsTrigger
              value="chat-history"
              className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
            >
              Chat History
            </TabsTrigger>
            <TabsTrigger
              value="usage-stats"
              className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
            >
              Usage Stats
            </TabsTrigger>
            <TabsTrigger
              value="publish"
              className="rounded-none data-[state=active]:border-primary data-[state=active]:border-b-2 border-b-2 border-transparent px-4 py-2"
            >
              Publish
            </TabsTrigger>
          </TabsList>

          <TabsContent value="settings" className={isFullWidth ? "w-full" : "max-w-3xl"}>
            <p className="text-sm text-muted-foreground mb-4">
              Configure your agent's settings, persona, and behavior.
            </p>
            <div className="mt-4">
              <AgentSettingsTab agent={agent} updateAgent={updateAgent} />
            </div>
          </TabsContent>

          <TabsContent value="preview" className="mt-4 w-full">
            <p className="text-sm text-muted-foreground mb-4">
              See how your agent will appear to end users and test its functionality.
            </p>
            <AgentPreviewTab agent={agent} organization={organization} />
          </TabsContent>

          <TabsContent value="knowledge" className={isFullWidth ? "w-full" : "max-w-3xl"}>
            <p className="text-sm text-muted-foreground mb-4">
              Upload documents and manage your agent's knowledge base.
            </p>
            <AgentKnowledgeTab agent={agent} updateAgent={updateAgent} />
          </TabsContent>

          <TabsContent value="chat-history" className={isFullWidth ? "w-full" : "max-w-3xl"}>
            <p className="text-sm text-muted-foreground mb-4">
              View past conversations with your agent.
            </p>
            <AgentChatHistoryTab agent={agent} />
          </TabsContent>

          <TabsContent value="usage-stats" className={isFullWidth ? "w-full" : "max-w-3xl"}>
            <p className="text-sm text-muted-foreground mb-4">
              Track metrics and analytics for your agent.
            </p>
            <AgentUsageStatsTab agent={agent} />
          </TabsContent>

          <TabsContent value="publish" className={isFullWidth ? "w-full" : "max-w-3xl"}>
            <p className="text-sm text-muted-foreground mb-4">
              Publish your agent and make it available to users.
            </p>
            <AgentPublishTab agent={agent} updateAgent={updateAgent} />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default AgentDetail;
