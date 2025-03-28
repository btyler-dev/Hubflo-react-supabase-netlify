
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent, TabsDescription } from "@/components/ui/tabs";
import MainLayout from "@/components/layout/MainLayout";
import { ArrowLeft } from "lucide-react";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import AgentKnowledgeTab from "@/components/agent/tabs/AgentKnowledgeTab";
import AgentSettingsTab from "@/components/agent/tabs/AgentSettingsTab";
import AgentPublishTab from "@/components/agent/tabs/AgentPublishTab";
import AgentChatHistoryTab from "@/components/agent/tabs/AgentChatHistoryTab";
import AgentUsageStatsTab from "@/components/agent/tabs/AgentUsageStatsTab";

const AgentDetail = () => {
  const [agent, setAgent] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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
        
        if (!data) {
          toast({
            variant: "destructive",
            title: "Agent not found",
            description: "The agent you're looking for doesn't exist.",
          });
          navigate("/agents");
          return;
        }

        setAgent(data);
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Failed to load agent",
          description: error.message || "An unexpected error occurred.",
        });
        navigate("/agents");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAgent();
  }, [id, navigate]);

  const updateAgent = async (updatedData: Partial<typeof agent>) => {
    if (!id) return false;

    try {
      const { error } = await supabase
        .from("agents")
        .update({ ...updatedData, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) throw error;

      setAgent(prev => ({ ...prev, ...updatedData }));
      
      toast({
        title: "Changes saved",
        description: "Your changes have been saved successfully.",
      });
      
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to save changes",
        description: error.message || "An unexpected error occurred.",
      });
      return false;
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => navigate("/agents")} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Agents
          </Button>
          <h1 className="text-3xl font-bold">{agent.title}</h1>
        </div>

        <Tabs defaultValue="preview" className="space-y-4">
          <div className="border-b pb-2">
            <TabsList className="w-full justify-start bg-transparent p-0 h-auto">
              <TabsTrigger 
                value="preview" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none py-2 px-4 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-auto"
              >
                Preview
              </TabsTrigger>
              <TabsTrigger 
                value="knowledge" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none py-2 px-4 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-auto"
              >
                Knowledge
              </TabsTrigger>
              <TabsTrigger 
                value="settings" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none py-2 px-4 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-auto"
              >
                Settings
              </TabsTrigger>
              <TabsTrigger 
                value="history" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none py-2 px-4 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-auto"
              >
                Chat History
              </TabsTrigger>
              <TabsTrigger 
                value="usage" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none py-2 px-4 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-auto"
              >
                Usage
              </TabsTrigger>
              <TabsTrigger 
                value="publish" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none py-2 px-4 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-auto"
              >
                Publish
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="preview" className="mt-4">
            <TabsDescription className="mb-4">
              See how your agent will appear to end users and test its functionality.
            </TabsDescription>
            <AgentPreviewTab agent={agent} />
          </TabsContent>

          <TabsContent value="knowledge" className="mt-4">
            <TabsDescription className="mb-4">
              Manage what your agent knows and how it should respond to users.
            </TabsDescription>
            <AgentKnowledgeTab agent={agent} updateAgent={updateAgent} />
          </TabsContent>

          <TabsContent value="settings" className="mt-4">
            <TabsDescription className="mb-4">
              Configure your agent's general settings and appearance.
            </TabsDescription>
            <AgentSettingsTab agent={agent} updateAgent={updateAgent} />
          </TabsContent>
          
          <TabsContent value="history" className="mt-4">
            <TabsDescription className="mb-4">
              View past conversations with your agent.
            </TabsDescription>
            <AgentChatHistoryTab agent={agent} />
          </TabsContent>
          
          <TabsContent value="usage" className="mt-4">
            <TabsDescription className="mb-4">
              Analytics and usage data for your agent.
            </TabsDescription>
            <AgentUsageStatsTab agent={agent} />
          </TabsContent>

          <TabsContent value="publish" className="mt-4">
            <TabsDescription className="mb-4">
              Activate your agent and share it with others.
            </TabsDescription>
            <AgentPublishTab agent={agent} updateAgent={updateAgent} />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default AgentDetail;
