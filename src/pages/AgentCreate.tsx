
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
        // Create new agent based on template, but don't copy the category
        const { data, error } = await supabase
          .from("agents")
          .insert({
            title: templateData.title,
            description: templateData.description || null,
            agent_name: templateData.agent_name || templateData.title,
            organization_id: organization.id,
            created_by: user.id,
            is_template: false,
            is_active: true
            // Note: category is intentionally not copied
          })
          .select()
          .single();
          
        if (error) throw error;
        
        // Copy form fields from the template
        if (templateData.id) {
          // First, fetch form fields from template
          const { data: formFields, error: fieldsError } = await supabase
            .from("form_fields")
            .select("*")
            .eq("agent_id", templateData.id);
            
          if (fieldsError) throw fieldsError;
          
          if (formFields && formFields.length > 0) {
            // Prepare form fields for insertion
            const newFormFields = formFields.map(field => ({
              title: field.title,
              field_key: field.field_key,
              is_required: field.is_required,
              position: field.position,
              agent_id: data.id
            }));
            
            // Insert form fields for the new agent
            const { error: insertError } = await supabase
              .from("form_fields")
              .insert(newFormFields);
              
            if (insertError) throw insertError;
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
