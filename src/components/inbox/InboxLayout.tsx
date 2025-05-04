import React from "react";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/layout/PageHeader";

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
    <div className="flex flex-col h-full w-full">
      <PageHeader title="Inbox" />

      {/* Main three-column layout */}
      <div className={cn("flex flex-1 overflow-hidden", className)}>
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
