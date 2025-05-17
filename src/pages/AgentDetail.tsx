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
import { Tabs, TabsContent } from "@/components/ui/tabs";
import AgentDetailTabs from "@/components/agent/detail/AgentDetailTabs";
import AgentStats from "@/components/agent/detail/AgentStats";
import { clearAllCaches } from "@/services/templateService";
import { X, MessageCircle } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import ChatBubble from "@/components/agent/ChatBubble";
import AgentSkillsTab from "@/components/agent/tabs/AgentSkillsTab";

const AgentDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("settings");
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
    setActiveTab(tab);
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
            <div className="flex items-center mb-2">
              <span className={`inline-flex px-2.5 py-0.5 text-xs font-medium rounded-full mr-2 ${
                agent.agent_type === 'calculator' 
                  ? 'bg-blue-100 text-blue-800' 
                  : 'bg-indigo-100 text-indigo-800'
              }`}>
                {agent.agent_type === 'calculator' ? 'Calculator' : 'Conversational'}
              </span>
              <span className="text-xs text-gray-500">
                {agent.agent_type === 'calculator' 
                  ? 'Generates single-output responses' 
                  : 'Supports multi-turn conversations'}
              </span>
            </div>
            <AgentDetailTabs activeTab={activeTab} onTabChange={handleTabChange} agentId={agent.id} showPreviewTab={false} />
          </AgentDetailHeader>
        </div>

        {/* Agent Type Cards */}
        <div className="max-w-[56rem] mx-auto px-6 mt-[6rem] mb-4">
          <h3 className="text-lg font-medium mb-3">Agent Type</h3>
          <div className="grid grid-cols-2 gap-4">
            <div 
              className={`border rounded-lg p-4 flex items-start gap-3 cursor-pointer transition-all
                ${agent.agent_type === 'calculator' ? 'border-blue-500 bg-blue-50' : 'hover:border-gray-400'}`}
              onClick={() => updateAgent({ agent_type: 'calculator' })}
            >
              <div className="p-2 rounded-full bg-blue-100 text-blue-600">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="18" x="3" y="3" rx="2" />
                  <path d="M9 13h6" />
                  <path d="M9 17h6" />
                  <path d="M9 9h6" />
                </svg>
              </div>
              <div>
                <h4 className="font-medium">Calculator Agent</h4>
                <p className="text-sm text-gray-600 mt-1">Generate single-output responses based on user input. No conversation flow.</p>
              </div>
              {agent.agent_type === 'calculator' && (
                <div className="ml-auto">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </div>
              )}
            </div>
            
            <div 
              className={`border rounded-lg p-4 flex items-start gap-3 cursor-pointer transition-all
                ${(!agent.agent_type || agent.agent_type === 'chat') ? 'border-blue-500 bg-blue-50' : 'hover:border-gray-400'}`}
              onClick={() => updateAgent({ agent_type: 'chat' })}
            >
              <div className="p-2 rounded-full bg-indigo-100 text-indigo-600">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <div>
                <h4 className="font-medium">Conversational Agent</h4>
                <p className="text-sm text-gray-600 mt-1">Interactive chat-based agent that converses with users over multiple turns.</p>
              </div>
              {(!agent.agent_type || agent.agent_type === 'chat') && (
                <div className="ml-auto">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </div>
              )}
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            Select the agent type that best suits your use case. This affects how the agent processes and responds to user inputs.
          </p>
        </div>

        <div className="flex-1 overflow-auto">
          <div className="max-w-[56rem] mx-auto px-6 py-8 pt-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col h-full">
              <TabsContent value="settings" className="h-full w-full mt-0">
                <AgentSettingsTab agent={agent} updateAgent={updateAgent} />
              </TabsContent>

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
