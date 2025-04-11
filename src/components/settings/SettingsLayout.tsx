
import React from "react";
import { ScrollArea } from "../ui/scroll-area";
import ModernPageHeader from "../layout/ModernPageHeader";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  tabs?: Array<{
    id: string;
    label: string;
    icon?: React.ReactNode;
    badge?: number;
  }>;
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
}

const SettingsLayout = ({ 
  children, 
  title, 
  description, 
  actions,
  tabs,
  activeTab,
  onTabChange
}: SettingsLayoutProps) => {
  return (
    <div className="container mx-auto max-w-4xl mt-8 bg-white h-full flex flex-col rounded-[9px]">
      <ModernPageHeader
        title={title}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={onTabChange}
        actions={actions}
      />
      
      {description && (
        <div className="px-8 pt-2 pb-4">
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      )}
      
      <div className="px-8 pb-8 flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
};

export default SettingsLayout;
