
import React from "react";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
}

const SettingsLayout = ({ children, title }: SettingsLayoutProps) => {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">{title}</h1>
      
      {children}
    </div>
  );
};

export default SettingsLayout;
