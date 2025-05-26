import { Link } from "react-router-dom";
import { Settings, Eye, FormInput, Share, MessageSquare, Zap, Book, Files, Shield } from "lucide-react";
import { useAgentConversations } from "@/hooks/chat/useAgentConversations";
import { useAuth } from "@/contexts/AuthContext";

type AgentDetailTabsProps = {
  activeTab: string;
  onTabChange?: (tab: string) => void;
  agentId: string;
  showPreviewTab?: boolean;
};

const AgentDetailTabs = ({
  activeTab,
  onTabChange,
  agentId,
  showPreviewTab = true
}: AgentDetailTabsProps) => {
  const { count, isLoading } = useAgentConversations(agentId);
  const { isAdmin } = useAuth();

  // Define an array of all field-related tab keys
  const fieldTabKeys = ["fields-pre-chat", "fields-in-chat", "fields-post-chat"];
  const isFieldTab = fieldTabKeys.includes(activeTab);

  const handleTabClick = (tab: string) => {
    if (onTabChange) {
      onTabChange(tab);
    }
  };

  return (
    <>
      <div
        className={`app-header-tab ${activeTab === "settings" ? "active" : ""}`}
        onClick={() => handleTabClick("settings")}
      >
        <span className="flex items-center">
          <Settings className="w-4 h-4 mr-1.5" />
          Settings
        </span>
      </div>

      {showPreviewTab && (
        <div
          className={`app-header-tab ${activeTab === "preview" ? "active" : ""}`}
          onClick={() => handleTabClick("preview")}
        >
          <span className="flex items-center">
            <Eye className="w-4 h-4 mr-1.5" />
            Preview
          </span>
        </div>
      )}

      <div
        className={`app-header-tab ${isFieldTab ? "active" : ""}`}
        onClick={() => handleTabClick("fields-pre-chat")}
      >
        <span className="flex items-center">
          <FormInput className="w-4 h-4 mr-1.5" />
          Fields
        </span>
      </div>

      <div
        className={`app-header-tab ${activeTab === "skills" ? "active" : ""}`}
        onClick={() => handleTabClick("skills")}
      >
        <span className="flex items-center">
          <Zap className="w-4 h-4 mr-1.5" />
          Skills
        </span>
      </div>

      <div
        className={`app-header-tab ${activeTab === "knowledge" ? "active" : ""}`}
        onClick={() => handleTabClick("knowledge")}
      >
        <span className="flex items-center">
          <Files className="w-4 h-4 mr-1.5" />
          Knowledge
        </span>
      </div>

      <div
        className={`app-header-tab ${activeTab === "rules" ? "active" : ""}`}
        onClick={() => handleTabClick("rules")}
      >
        <span className="flex items-center">
          <Book className="w-4 h-4 mr-1.5" />
          Rules
        </span>
      </div>

      <Link to={`/inbox?agent=${agentId}`} className="no-underline">
        <div
          className={`app-header-tab ${activeTab === "conversations" ? "active" : ""}`}
        >
          <span className="flex items-center">
            <MessageSquare className="w-4 h-4 mr-1.5" />
            Conversations
            {!isLoading && count > 0 && (
              <span className="app-header-tab-badge">{count}</span>
            )}
          </span>
        </div>
      </Link>

      <div
        className={`app-header-tab ${activeTab === "publish" ? "active" : ""}`}
        onClick={() => handleTabClick("publish")}
      >
        <span className="flex items-center">
          <Share className="w-4 h-4 mr-1.5" />
          Publish
        </span>
      </div>

      {/* Admin Tab - Only show for super admins */}
      {isAdmin && (
        <div
          className={`app-header-tab ${activeTab === "admin" ? "active" : ""}`}
          onClick={() => handleTabClick("admin")}
        >
          <span className="flex items-center">
            <Shield className="w-4 h-4 mr-1.5" />
            Admin
          </span>
        </div>
      )}
    </>
  );
};

export default AgentDetailTabs;
