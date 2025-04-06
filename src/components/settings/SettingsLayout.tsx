
import React from "react";
import { ScrollArea } from "../ui/scroll-area";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string; // Make description optional
}

const SettingsLayout = ({ children, title, description }: SettingsLayoutProps) => {
  return (
    <div className="container mx-auto p-3 md:p-4 lg:p-6 max-w-4xl h-full flex flex-col">
      <div className="modern-page-header">
        <div>
          <h1 className="modern-page-title">{title}</h1>
          {description && <p className="modern-page-description">{description}</p>}
        </div>
      </div>
      
      <ScrollArea className="flex-1 overflow-y-auto pb-6">
        {children}
      </ScrollArea>
    </div>
  );
};

export default SettingsLayout;
