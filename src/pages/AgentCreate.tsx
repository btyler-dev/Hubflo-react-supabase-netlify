
import React, { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const AgentCreate = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, organization } = useAuth();
  const { toast } = useToast();
  const templateData = location.state?.templateData;
  
  useEffect(() => {
    const createAgentFromTemplate = async () => {
      if (!templateData || !user || !organization) return;
      
      try {
        // Extract fields we don't want to copy
        const {
          id: templateId,
          created_at,
          updated_at,
          created_by,
          organization_id,
          is_template,
          public_id,
          ...agentData
        } = templateData;
        
        // Create new agent based on template
        const { data, error } = await supabase
          .from("agents")
          .insert({
            ...agentData,
            organization_id: organization.id,
            created_by: user.id,
            is_template: false,
            is_active: true
          })
          .select()
          .single();
          
        if (error) throw error;
        
        // If there are form fields in the template, copy them
        const { data: formFields, error: formFieldsError } = await supabase
          .from("form_fields")
          .select("*")
          .eq("agent_id", templateId);
        
        if (formFieldsError) {
          console.error("Error fetching form fields:", formFieldsError);
        } else if (formFields && formFields.length > 0) {
          // Prepare form fields for new agent
          const newFormFields = formFields.map(field => {
            const { 
              id, 
              created_at, 
              updated_at, 
              agent_id,
              ...fieldData 
            } = field;
            
            return {
              ...fieldData,
              agent_id: data.id
            };
          });
          
          // Insert form fields for new agent
          const { error: insertFieldsError } = await supabase
            .from("form_fields")
            .insert(newFormFields);
          
          if (insertFieldsError) {
            console.error("Error copying form fields:", insertFieldsError);
          }
        }
        
        // Navigate to the new agent
        toast({
          title: "Agent Created",
          description: `${data.title} has been created successfully.`,
        });
        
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
    
    createAgentFromTemplate();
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
