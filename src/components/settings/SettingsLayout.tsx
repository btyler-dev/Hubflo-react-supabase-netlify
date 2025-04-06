
import React from "react";
import { ScrollArea } from "../ui/scroll-area";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

const SettingsLayout = ({ children, title, description }: SettingsLayoutProps) => {
  return (
    <div className="container mx-auto p-3 md:p-4 lg:p-6 max-w-4xl h-full flex flex-col">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold mb-2">{title}</h1>
            {description && (
              <p className="text-base text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
      </div>
      
      <ScrollArea className="flex-1 overflow-y-auto pb-6">
        {children}
      </ScrollArea>
    </div>
  );
};

export default SettingsLayout;
