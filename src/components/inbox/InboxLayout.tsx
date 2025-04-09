
import React from "react";
import { cn } from "@/lib/utils";

interface InboxLayoutProps {
  conversationList: React.ReactNode;
  conversationDetails: React.ReactNode;
  formFields: React.ReactNode;
  className?: string;
}

const InboxLayout = ({ 
  conversationList, 
  conversationDetails, 
  formFields, 
  className 
}: InboxLayoutProps) => {
  return (
    <div className="flex flex-col h-full">
      {/* Header with border-bottom */}
      <div className="p-4 border-b">
        <h1 className="text-xl font-semibold">Inbox</h1>
      </div>
      
      {/* Main three-column layout */}
      <div className={cn("flex flex-grow h-[calc(100%-57px)] overflow-hidden", className)}>
        {/* Sidebar with conversations */}
        <div className="w-80 flex-shrink-0 border-r bg-white overflow-y-auto">
          {conversationList}
        </div>
        
        {/* Main content */}
        <div className="flex-1 overflow-hidden flex">
          {/* Chat area */}
          <div className="flex-1 overflow-hidden bg-white">
            {conversationDetails}
          </div>
          
          {/* Form fields panel */}
          <div className="w-72 flex-shrink-0 border-l bg-white overflow-y-auto">
            {formFields}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InboxLayout;
