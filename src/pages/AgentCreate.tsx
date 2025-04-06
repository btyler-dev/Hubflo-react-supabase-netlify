
import React, { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { createAgentFromTemplate } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";
import { TemplateAgent } from "@/services/templateService";

const AgentCreate = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, organization } = useAuth();
  const { toast } = useToast();
  const templateData = location.state?.templateData as TemplateAgent | undefined;
  
  useEffect(() => {
    const createNewAgentFromTemplate = async () => {
      if (!templateData || !user || !organization) return;
      
      try {
        // Use the template service function to create a new agent
        const { data, error } = await createAgentFromTemplate(
          templateData,
          organization.id,
          user.id
        );
        
        if (error) throw error;
        
        // Show success message
        toast({
          title: "Agent Created",
          description: `${data.title} has been created successfully.`,
        });
        
        // Navigate to the new agent
        navigate(`/agents/${data.id}`);
      } catch (error: any) {
        console.error("Error creating agent from template:", error);
        toast({
          variant: "destructive",
          title: "Failed to create agent",
          description: error.message || "An unexpected error occurred.",
        });
        navigate("/agents");
      }
    };
    
    createNewAgentFromTemplate();
  }, [templateData, user, organization, navigate, toast]);
  
  // If no template data is available, redirect to agents list
  if (!templateData) {
    return <Navigate to="/agents" replace />;
  }
  
  // Show loading while creating agent
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
        <p>Creating your agent...</p>
      </div>
    </div>
  );
};

export default AgentCreate;
