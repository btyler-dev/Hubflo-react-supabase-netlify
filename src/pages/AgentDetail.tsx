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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AgentDetailTabs from "@/components/agent/detail/AgentDetailTabs";
import AgentStats from "@/components/agent/detail/AgentStats";
import { clearAllCaches } from "@/services/templateService";
import { X, MessageCircle, Info } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import ChatBubble from "@/components/agent/ChatBubble";
import AgentSkillsTab from "@/components/agent/tabs/AgentSkillsTab";

// Component for the fields sub-tabs
const FieldsTabs = ({ activeFieldTab, onTabChange }: { activeFieldTab: string, onTabChange: (tab: string) => void }) => {
  return (
    <div className="mb-8">
      <TabsList>
        <TabsTrigger 
          value="fields-pre-chat" 
          onClick={() => onTabChange("fields-pre-chat")}
          className={activeFieldTab === "fields-pre-chat" ? "data-[state=active]" : ""}
        >
          Before the chat starts
        </TabsTrigger>
        <TabsTrigger 
          value="fields-in-chat" 
          onClick={() => onTabChange("fields-in-chat")}
          className={activeFieldTab === "fields-in-chat" ? "data-[state=active]" : ""}
        >
          During the chat
        </TabsTrigger>
        <TabsTrigger 
          value="fields-post-chat" 
          onClick={() => onTabChange("fields-post-chat")}
          className={activeFieldTab === "fields-post-chat" ? "data-[state=active]" : ""}
        >
          Extracted post chat
        </TabsTrigger>
      </TabsList>
    </div>
  );
};

const AgentDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("settings");
  const [activeFieldTab, setActiveFieldTab] = useState<string>("fields-pre-chat");
  const { organization } = useAuth();
  const { toast } = useToast();
  const [previewExpanded, setPreviewExpanded] = useState(false);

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
      // Skip update if no changes were made
      const hasChanges = Object.entries(data).some(([key, value]) => agent[key] !== value);
      
      if (!hasChanges) {
        return true; // Return success but don't show toast or make DB call
      }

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
    // If tab is "form", redirect to fields-pre-chat tab
    if (tab === "form") {
      setActiveTab("fields-pre-chat");
      setActiveFieldTab("fields-pre-chat");
    } else if (tab.startsWith("fields")) {
      setActiveTab(tab);
      setActiveFieldTab(tab);
    } else {
      setActiveTab(tab);
    }
  };

  // The chat bubble animation style
  const avatarPulseStyle = {
    animation: 'avatar-pulse 2s infinite',
  };

  // Define the animation in a style tag if it doesn't exist
  const ensureAnimationStyles = () => {
    const styleId = 'avatar-pulse-animation';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        @keyframes avatar-pulse {
          0% {
            transform: scale(1);
            opacity: 0.7;
          }
          50% {
            transform: scale(1.2);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 0;
          }
        }
      `;
      document.head.appendChild(style);
    }
  };

  // Ensure animation styles are added
  ensureAnimationStyles();

  // Get the first letters for avatar fallback
  const getInitials = (name: string) => {
    return name?.charAt(0).toUpperCase() || 'A';
  };

  const welcomeMessage = agent.welcome_message || "Hi! How can I assist you?";
  const brandColor = organization?.brand_color || "#060520";

  return (
    <MainLayout>
      <div className="w-full flex flex-col flex-1 bg-white">
        <div>
          <AgentDetailHeader
            agent={agent}
            updateAgent={updateAgent}
            actions={<AgentStats agentId={agent.id} />}
          >
            <AgentDetailTabs activeTab={activeTab} onTabChange={handleTabChange} agentId={agent.id} showPreviewTab={false} />
          </AgentDetailHeader>
        </div>

        <div className="flex-1 overflow-auto">
          <div className="max-w-[56rem] mx-auto px-6 py-8 pt-[17rem]">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full flex-1 flex flex-col h-full">
              <TabsContent value="settings" className="h-full w-full mt-0">
                <AgentSettingsTab agent={agent} updateAgent={updateAgent} />
              </TabsContent>

              {/* Fields tabs */}
              <TabsContent value="fields-pre-chat" className="h-full w-full mt-0">
                <div className="space-y-6">
                  {/* Info box at top */}
                  <div className="bg-gray-100 rounded-lg p-4 mb-4 border border-gray-300">
                    <p className="text-sm text-gray-700 flex items-start">
                      <Info className="h-4 w-4 mr-2 text-blue-600 mt-0.5 flex-shrink-0" />
                      Fields can be collected by the AI during a conversation with a user.
                      The AI will ask for these fields to gather information.
                    </p>
                  </div>
                  
                  {/* Fields sub-tabs navigation */}
                  <FieldsTabs activeFieldTab={activeFieldTab} onTabChange={handleTabChange} />
                  
                  {/* Fields description */}
                  <div className="mb-6">
                    <h2 className="text-lg font-medium text-gray-900 mb-2">Before the chat starts (form)</h2>
                    <p className="text-gray-600">These fields will be collected from the user before the chat starts. For example, name, email, or any other information you want to collect upfront.</p>
                  </div>
                  
                  {/* Fields content */}
                  <AgentFormFieldsTab agent={agent} fieldSection="pre-session" />
                </div>
              </TabsContent>
              
              <TabsContent value="fields-in-chat" className="h-full w-full mt-0">
                <div className="space-y-6">
                  {/* Fields sub-tabs navigation */}
                  <FieldsTabs activeFieldTab={activeFieldTab} onTabChange={handleTabChange} />
                  
                  {/* Fields description */}
                  <div className="mb-6">
                    <h2 className="text-lg font-medium text-gray-900 mb-2">During the chat (asked by the AI agent)</h2>
                    <p className="text-gray-600">These fields will be collected by the AI naturally during the conversation. For example, asking about project goals, timeline, or specific preferences.</p>
                  </div>
                  
                  {/* Fields content */}
                  <AgentFormFieldsTab agent={agent} fieldSection="in_conversation" />
                </div>
              </TabsContent>
              
              <TabsContent value="fields-post-chat" className="h-full w-full mt-0">
                <div className="space-y-6">
                  {/* Fields sub-tabs navigation */}
                  <FieldsTabs activeFieldTab={activeFieldTab} onTabChange={handleTabChange} />
                  
                  {/* Fields description */}
                  <div className="mb-6">
                    <h2 className="text-lg font-medium text-gray-900 mb-2">Extracted post chat</h2>
                    <p className="text-gray-600">These fields will be automatically extracted from the conversation after it ends. For example, summarizing key points, extracting action items, or identifying important information.</p>
                  </div>
                  
                  {/* Fields content */}
                  <AgentFormFieldsTab agent={agent} fieldSection="post_conversation" />
                </div>
              </TabsContent>

              {/* Legacy tab for backward compatibility */}
              <TabsContent value="form" className="h-full w-full mt-0">
                <AgentFormFieldsTab agent={agent} />
              </TabsContent>

              <TabsContent value="skills" className="h-full w-full mt-0">
                <AgentSkillsTab agent={agent} updateAgent={updateAgent} />
              </TabsContent>

              <TabsContent value="publish" className="h-full w-full mt-0">
                <AgentPublishTab agent={agent} updateAgent={updateAgent} />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Floating chat preview */}
        <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
          {previewExpanded ? (
            <div className="w-[400px] h-[600px] mb-4 bg-white rounded-lg shadow-xl overflow-hidden transition-all duration-300">
              <div className="relative w-full h-full bg-white">
                <button 
                  className="absolute top-4 right-4 z-10 bg-white rounded-full p-1 shadow-md hover:bg-gray-100"
                  onClick={() => setPreviewExpanded(false)}
                  aria-label="Close preview"
                >
                  <X className="h-4 w-4" />
                </button>
                <AgentPreviewTab 
                  agent={agent} 
                  organization={organization} 
                  hideHeader={false}
                />
              </div>
            </div>
          ) : (
            <>
              {/* Test badge */}
              <div className="bg-amber-100 text-amber-800 font-medium text-sm px-3 py-1 rounded-full mb-3 shadow-sm">
                Test your agent
              </div>
              
              {/* Message greeting bubble */}
              <div className="bg-white rounded-xl py-2 px-4 shadow-md mb-2 max-w-[240px] relative">
                <p className="text-gray-800 text-sm">{welcomeMessage}</p>
                <div className="absolute bottom-[-8px] right-4 h-4 w-4 bg-white transform rotate-45"></div>
              </div>
              
              {/* Avatar button */}
              <button
                onClick={() => setPreviewExpanded(true)}
                className="relative rounded-full shadow-lg p-0 overflow-visible"
                style={{ width: '60px', height: '60px' }}
                aria-label="Show agent preview"
              >
                <div className="relative h-full w-full">
                  <Avatar className="h-full w-full relative z-10">
                    {agent.avatar_url ? (
                      <AvatarImage src={agent.avatar_url} alt={agent.title} className="z-10" />
                    ) : (
                      <AvatarFallback 
                        style={{
                          backgroundColor: brandColor,
                          color: (brandColor === "#ffffff" || brandColor === "#fff") ? "#000000" : "#ffffff",
                          position: 'relative',
                          zIndex: 10
                        }}
                      >
                        <MessageCircle size={28} />
                      </AvatarFallback>
                    )}
                  </Avatar>
                  
                  {/* Pulse animation element positioned around the avatar */}
                  <span
                    className="absolute inset-[-5px] rounded-full z-0"
                    style={{
                      backgroundColor: `${brandColor}66`, // 40% opacity
                      ...avatarPulseStyle
                    }}
                  ></span>
                </div>
              </button>
            </>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default AgentDetail;
