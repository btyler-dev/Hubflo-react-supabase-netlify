
import React from "react";

type HeaderTab = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number;
};

type ModernPageHeaderProps = {
  title: string;
  tabs?: HeaderTab[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  actions?: React.ReactNode;
  backButton?: React.ReactNode;
};

const ModernPageHeader: React.FC<ModernPageHeaderProps> = ({
  title,
  tabs = [],
  activeTab,
  onTabChange,
  actions,
  backButton,
}) => {
  return (
    <header className="app-header">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          {backButton && backButton}
          <h1 className="app-header-title">{title}</h1>
        </div>
        
        {actions && (
          <div className="app-header-actions">
            {actions}
          </div>
        )}
      </div>
      
      {tabs.length > 0 && (
        <div className="app-header-tabs">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`app-header-tab ${tab.id === activeTab ? "active" : ""}`}
              onClick={() => onTabChange && onTabChange(tab.id)}
            >
              <span className="flex items-center">
                {tab.icon && <span className="mr-1.5">{tab.icon}</span>}
                {tab.label}
                {tab.badge !== undefined && (
                  <span className="app-header-tab-badge">{tab.badge}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
      
      <div className="app-header-divider"></div>
    </header>
  );
};

export default ModernPageHeader;
