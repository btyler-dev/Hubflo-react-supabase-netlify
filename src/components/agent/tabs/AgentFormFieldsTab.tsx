
import React from "react";

type AgentFormFieldsTabProps = {
  agent: any;
};

const AgentFormFieldsTab = ({ agent }: AgentFormFieldsTabProps) => {
  return (
    <div className="w-full">
      <p className="text-sm text-muted-foreground mb-4">
        Configure the form fields that will be displayed to users before they can start a conversation with this agent.
      </p>
      
      {/* Form fields implementation with full width */}
      <div className="py-10 text-center text-muted-foreground w-full">
        <p>Form fields configuration will be available soon.</p>
      </div>
    </div>
  );
};

export default AgentFormFieldsTab;
