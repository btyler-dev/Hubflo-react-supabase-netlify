
import React from "react";
import { ScrollArea } from "../ui/scroll-area";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

const SettingsLayout = ({ children, title, description }: SettingsLayoutProps) => {
  return (
    <div className="container mx-auto p-3 md:p-4 lg:p-6 max-w-4xl">
      <div className="modern-page-header flex justify-between items-start">
        <div>
          <h1 className="modern-page-title text-[22px] font-semibold text-[#060520]">{title}</h1>
          {description && <p className="modern-page-description">{description}</p>}
        </div>
      </div>
      
      <div className="pb-6">
        {children}
      </div>
    </div>
  );
};

export default SettingsLayout;
