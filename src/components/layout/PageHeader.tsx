import React from "react";
import { Button } from "@/components/ui/button";

type PageHeaderProps = {
  title: string;
  subtitle?: string | JSX.Element;
  children?: React.ReactNode;
};

const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  children
}) => {
  return (
    <div className="sticky top-0 z-50 w-full bg-white border-b border-gray-200 py-3 px-6 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-medium">{title}</h1>
        {subtitle && (
          <span className="text-sm text-muted-foreground">{subtitle}</span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {children}
        <Button 
          size="sm" 
          className="bg-[#ecb22d] hover:bg-[#ecb22d]/90 text-white border-0"
        >
          Upgrade
        </Button>
        <Button variant="ghost" size="icon" className="text-2xl hover:bg-transparent p-0">
          🎁
        </Button>
      </div>
    </div>
  );
};

export default PageHeader; 