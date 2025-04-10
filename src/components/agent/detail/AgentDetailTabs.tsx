
import { Link } from "react-router-dom";
import { Settings, Eye, FormInput, Share, MessageSquare } from "lucide-react";

type AgentDetailTabsProps = {
  activeTab: string;
  onTabChange?: (tab: string) => void;
};

const AgentDetailTabs = ({ activeTab, onTabChange }: AgentDetailTabsProps) => {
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
      
      <div
        className={`app-header-tab ${activeTab === "preview" ? "active" : ""}`}
        onClick={() => handleTabClick("preview")}
      >
        <span className="flex items-center">
          <Eye className="w-4 h-4 mr-1.5" />
          Preview
        </span>
      </div>
      
      <div
        className={`app-header-tab ${activeTab === "form" ? "active" : ""}`}
        onClick={() => handleTabClick("form")}
      >
        <span className="flex items-center">
          <FormInput className="w-4 h-4 mr-1.5" />
          Form Fields
        </span>
      </div>
      
      <div
        className={`app-header-tab ${activeTab === "conversations" ? "active" : ""}`}
        onClick={() => handleTabClick("conversations")}
      >
        <span className="flex items-center">
          <MessageSquare className="w-4 h-4 mr-1.5" />
          Conversations
          <span className="app-header-tab-badge">12</span>
        </span>
      </div>
      
      <div
        className={`app-header-tab ${activeTab === "publish" ? "active" : ""}`}
        onClick={() => handleTabClick("publish")}
      >
        <span className="flex items-center">
          <Share className="w-4 h-4 mr-1.5" />
          Publish
        </span>
      </div>
    </>
  );
};

export default AgentDetailTabs;
