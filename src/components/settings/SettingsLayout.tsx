import React from "react";
import MainLayout from "../layout/MainLayout";
import PageHeader from "../layout/PageHeader";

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
    <MainLayout>
      {/* Fixed PageHeader */}
      <PageHeader title={title} />
      
      {/* Scrollable content area */}
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto max-w-4xl py-8">
          {description && (
            <div className="mb-6">
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          )}
          
          {children}
        </div>
      </div>
    </MainLayout>
  );
};

export default SettingsLayout;
