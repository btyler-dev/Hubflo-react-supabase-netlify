
import React from "react";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

const SettingsLayout = ({ children, title, description }: SettingsLayoutProps) => {
  return (
    <div className="container mx-auto p-3 md:p-4 lg:p-6 max-w-4xl">
      <h1 className="font-bold mb-4">{title}</h1>
      {description && (
        <p className="text-base text-muted-foreground mb-4">{description}</p>
      )}
      
      {children}
    </div>
  );
};

export default SettingsLayout;
