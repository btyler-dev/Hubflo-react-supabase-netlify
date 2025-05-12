import { useState } from "react";
import { Globe, Calendar, Video, FileText, Mail, AlertCircle, Settings, Languages, PhoneCall, BellRing, MessageSquarePlus } from "lucide-react";
import SkillCard from "../skills/SkillCard";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import SchedulingSkillModal, { SchedulingSkillConfig } from "../skills/SchedulingSkillModal";

interface AgentSkillsTabProps {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
}

const AgentSkillsTab = ({ agent, updateAgent }: AgentSkillsTabProps) => {
  // State for modals
  const [isSchedulingModalOpen, setIsSchedulingModalOpen] = useState(false);
  
  // Web search skill state
  const isWebSearchEnabled = agent.allow_web_search === "enabled";
  
  // Scheduling skill state
  const schedulingConfig = agent.skills_scheduling || null;
  const isSchedulingEnabled = !!schedulingConfig?.enabled;
  
  // Toggle handlers
  const handleWebSearchToggle = async (enabled: boolean) => {
    try {
      const success = await updateAgent({
        allow_web_search: enabled ? "enabled" : "disabled"
      });
      
      if (success) {
        toast.success(`Web search ${enabled ? "enabled" : "disabled"}`);
      } else {
        toast.error("Failed to update web search setting");
      }
    } catch (error) {
      console.error("Error updating web search setting:", error);
      toast.error("An error occurred while updating web search");
    }
  };

  const handleSchedulingToggle = async (enabled: boolean) => {
    try {
      // If enabling and no configuration exists, open the modal
      if (enabled && !schedulingConfig) {
        setIsSchedulingModalOpen(true);
        return;
      }
      
      // Otherwise, just update the enabled state
      const newConfig: SchedulingSkillConfig = {
        ...schedulingConfig,
        enabled,
        booking_type: schedulingConfig?.booking_type || "Calendly",
        scheduling_link: schedulingConfig?.scheduling_link || "",
        instructions: schedulingConfig?.instructions || ""
      };
      
      const success = await updateAgent({
        skills_scheduling: newConfig
      });
      
      if (success) {
        toast.success(`Scheduling skill ${enabled ? "enabled" : "disabled"}`);
      } else {
        toast.error("Failed to update scheduling setting");
      }
    } catch (error) {
      console.error("Error updating scheduling setting:", error);
      toast.error("An error occurred while updating scheduling");
    }
  };
  
  const handleSchedulingConfigSave = async (config: SchedulingSkillConfig) => {
    try {
      // Preserve the current enabled state
      const newConfig = {
        ...config,
        enabled: isSchedulingEnabled
      };
      
      const success = await updateAgent({
        skills_scheduling: newConfig
      });
      
      return success;
    } catch (error) {
      console.error("Error saving scheduling configuration:", error);
      return false;
    }
  };
  
  // Disabled skill component with badge
  const DisabledSkill = ({ 
    icon, 
    title, 
    subtitle,
    comingSoonMessage = "Coming soon" 
  }: { 
    icon: React.ReactNode; 
    title: string; 
    subtitle: string;
    comingSoonMessage?: string;
  }) => (
    <div className="relative h-full">
      <Badge 
        className="absolute -top-2 right-6 z-10 bg-gray-500 text-white font-semibold" 
        variant="secondary"
      >
        Coming Soon
      </Badge>
      <div className="opacity-75 h-full">
        <SkillCard
          icon={icon}
          title={title}
          subtitle={subtitle}
          enabled={false}
          onToggle={() => toast.info(`${title} skill coming soon: ${comingSoonMessage}`)}
          disabled={true}
          vertical={true}
        />
      </div>
    </div>
  );
  
  return (
    <div className="space-y-6 py-2">
      <div className="mb-6">
        <p className="text-base text-gray-500">Enable skills to enhance your agent's capabilities</p>
      </div>
      
      {/* All Skills Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Web Search Skill */}
        <div className={isWebSearchEnabled ? "relative" : ""}>
          {isWebSearchEnabled && (
            <Badge 
              className="absolute -top-2 right-6 z-10 bg-green-500 text-white font-semibold" 
              variant="secondary"
            >
              Active
            </Badge>
          )}
          <div className={isWebSearchEnabled ? "ring-1 ring-green-300 rounded-lg h-full" : "h-full"}>
            <SkillCard
              icon={<Globe className="h-5 w-5" />}
              title="Web Search"
              subtitle="Allow your agent to search the web for up-to-date information beyond its training data"
              enabled={isWebSearchEnabled}
              onToggle={handleWebSearchToggle}
              vertical={true}
            />
          </div>
        </div>
        
        {/* Scheduling Skill */}
        <div className={isSchedulingEnabled ? "relative" : ""}>
          {isSchedulingEnabled && (
            <Badge 
              className="absolute -top-2 right-6 z-10 bg-green-500 text-white font-semibold" 
              variant="secondary"
            >
              Active
            </Badge>
          )}
          <div className={isSchedulingEnabled ? "ring-1 ring-green-300 rounded-lg h-full" : "h-full"}>
            <SkillCard
              icon={<Calendar className="h-5 w-5" />}
              title="Scheduling"
              subtitle="Let your agent display and book appointments directly in chat using your calendar service"
              enabled={isSchedulingEnabled}
              onToggle={handleSchedulingToggle}
              vertical={true}
              configSection={
                <div className="flex justify-between items-center mt-3">
                  <p className="text-sm text-gray-500">
                    {schedulingConfig?.booking_type ? (
                      <>Type: {schedulingConfig.booking_type}</>
                    ) : (
                      <span className="text-amber-600">Configuration required</span>
                    )}
                  </p>
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="flex items-center gap-1"
                    onClick={() => setIsSchedulingModalOpen(true)}
                  >
                    <Settings className="h-4 w-4" />
                    Configure
                  </Button>
                </div>
              }
            />
          </div>
        </div>
        
        {/* Multi-language Support */}
        <DisabledSkill
          icon={<Languages className="h-5 w-5" />}
          title="Multi-language"
          subtitle="Enable your agent to communicate in multiple languages and automatically translate responses"
          comingSoonMessage="Support for over 30 languages coming soon"
        />
        
        {/* Talk to Human */}
        <DisabledSkill
          icon={<PhoneCall className="h-5 w-5" />}
          title="Talk to Human"
          subtitle="Allow users to request escalation to a human agent when they need additional assistance"
          comingSoonMessage="Seamless handoff to human support coming soon"
        />
        
        {/* Slack Notifications */}
        <DisabledSkill
          icon={<BellRing className="h-5 w-5" />}
          title="Slack Notifications"
          subtitle="Get notified in Slack when users interact with your agent or require attention"
          comingSoonMessage="Connect your Slack workspace for real-time notifications"
        />
        
        {/* Suggested Replies */}
        <DisabledSkill
          icon={<MessageSquarePlus className="h-5 w-5" />}
          title="Suggested Replies"
          subtitle="Present users with smart reply suggestions to streamline conversation flow"
          comingSoonMessage="AI-powered conversation suggestions coming soon"
        />
        
        {/* Video */}
        <DisabledSkill
          icon={<Video className="h-5 w-5" />}
          title="Show Video"
          subtitle="Allow your agent to display relevant videos in responses"
          comingSoonMessage="Embed videos from YouTube and other platforms in agent responses"
        />
        
        {/* File Analysis */}
        <DisabledSkill
          icon={<FileText className="h-5 w-5" />}
          title="File Analysis"
          subtitle="Enable your agent to analyze uploaded documents and provide insights"
          comingSoonMessage="Upload and analyze PDFs, spreadsheets, and other documents"
        />
        
        {/* Email Someone */}
        <DisabledSkill
          icon={<Mail className="h-5 w-5" />}
          title="Email Someone"
          subtitle="Let your agent send emails to contacts on your behalf"
          comingSoonMessage="Send emails to contacts directly from conversations"
        />
      </div>
      
      {/* Scheduling Skill Modal */}
      <SchedulingSkillModal
        isOpen={isSchedulingModalOpen}
        onClose={() => setIsSchedulingModalOpen(false)}
        initialValues={schedulingConfig}
        onSave={handleSchedulingConfigSave}
      />
    </div>
  );
};

export default AgentSkillsTab; 