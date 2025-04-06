
import React, { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { createAgentFromTemplate } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";

const AgentCreate = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, organization } = useAuth();
  const { toast } = useToast();
  const templateData = location.state?.templateData;
  
  useEffect(() => {
    const initAgentCreation = async () => {
      if (!templateData || !user || !organization) return;
      
      try {
        console.log("Creating agent from template:", templateData);
        const result = await createAgentFromTemplate(templateData, organization.id, user.id);
        
        if (result.error) {
          throw new Error(result.error.message || "Failed to create agent from template");
        }
        
        // Navigate to the new agent
        toast({
          title: "Agent Created",
          description: `${result.data.title} has been created successfully.`,
        });
        
        // Navigate to the agent detail page using the ID from the created agent
        navigate(`/agents/${result.data.id}`);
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
    
    initAgentCreation();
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
