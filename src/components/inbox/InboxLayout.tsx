
import React from "react";
import { cn } from "@/lib/utils";

interface InboxLayoutProps {
  sidebar: React.ReactNode;
  content: React.ReactNode;
  className?: string;
}

const InboxLayout = ({ sidebar, content, className }: InboxLayoutProps) => {
  return (
    <div className={cn("flex h-full", className)}>
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0 border-r bg-white overflow-y-auto">
        {sidebar}
      </div>
      
      {/* Main content */}
      <div className="flex-1 overflow-hidden">
        {content}
      </div>
    </div>
  );
};

export default InboxLayout;
