import React from "react";

type AgentFormFieldsTabProps = {
  agent: any;
};

const AgentFormFieldsTab = ({ agent }: AgentFormFieldsTabProps) => {
  // This is a placeholder component for the form fields tab
  // The actual implementation would need to be provided
  
  return (
    <div className="w-full">
      <p className="text-sm text-muted-foreground mb-4">
        Configure the form fields that will be displayed to users before they can start a conversation with this agent.
      </p>
      
      {/* Form fields implementation would go here */}
      <div className="py-10 text-center text-muted-foreground">
        <p>Form fields configuration will be available soon.</p>
      </div>
    </div>
  );
};

export default AgentFormFieldsTab;
