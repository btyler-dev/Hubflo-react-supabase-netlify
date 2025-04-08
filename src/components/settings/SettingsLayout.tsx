
import React from "react";
import { ScrollArea } from "../ui/scroll-area";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

const SettingsLayout = ({ children, title, description }: SettingsLayoutProps) => {
  return (
    <div className="container mx-auto p-3 md:p-4 lg:p-6 max-w-4xl h-full overflow-hidden">
      <div className="modern-page-header">
        <div>
          <h1 className="modern-page-title">{title}</h1>
          {description && <p className="modern-page-description">{description}</p>}
        </div>
      </div>
      
      <div className="flex-1 overflow-auto">
        <div className="pb-6">
          {children}
        </div>
      </div>
    </div>
  );
};

export default SettingsLayout;
