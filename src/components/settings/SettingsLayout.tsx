
import React from "react";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

const SettingsLayout = ({ children, title, description }: SettingsLayoutProps) => {
  return (
    <div className="container mx-auto p-3 md:p-4 lg:p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">{title}</h1>
        {description && (
          <p className="text-base text-muted-foreground">{description}</p>
        )}
      </div>
      
      {children}
    </div>
  );
};

export default SettingsLayout;
