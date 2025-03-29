
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsDescription } from "@/components/ui/tabs";
import MainLayout from "@/components/layout/MainLayout";

interface SettingsLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

const SettingsLayout = ({ children, title, description }: SettingsLayoutProps) => {
  const location = useLocation();
  const currentPath = location.pathname;

  return (
    <MainLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-2">{title}</h1>
        {description && <p className="text-muted-foreground mb-6">{description}</p>}
        
        <Tabs
          defaultValue={getTabValue(currentPath)}
          className="mb-8"
          asChild
        >
          <div>
            <TabsList className="mb-2 w-full md:w-auto">
              <TabsTrigger value="business" asChild>
                <Link to="/settings/business">Business</Link>
              </TabsTrigger>
              <TabsTrigger value="appearance" asChild>
                <Link to="/settings/appearance">Appearance</Link>
              </TabsTrigger>
              <TabsTrigger value="contact" asChild>
                <Link to="/settings/contact">Contact</Link>
              </TabsTrigger>
            </TabsList>
            <TabsDescription>
              {getTabDescription(currentPath)}
            </TabsDescription>
          </div>
        </Tabs>
        
        {children}
      </div>
    </MainLayout>
  );
};

function getTabValue(path: string): string {
  if (path.includes("/settings/appearance")) return "appearance";
  if (path.includes("/settings/contact")) return "contact";
  return "business";
}

function getTabDescription(path: string): string {
  if (path.includes("/settings/appearance")) {
    return "Customize your organization's visual identity with logos, banners, and brand colors.";
  }
  if (path.includes("/settings/contact")) {
    return "Manage your organization's contact information that clients and agents will use.";
  }
  return "Configure your organization's core business information and details.";
}

export default SettingsLayout;
