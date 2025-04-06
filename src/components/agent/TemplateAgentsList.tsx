
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { fetchTemplateAgents, createCPALeadGenTemplate } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";

type DbTemplateAgent = {
  id: string;
  title: string;
  description: string | null;
  agent_name: string | null;
  is_template: boolean;
  organization_id: string;
  category: string | null;
  [key: string]: any;
};

interface TemplateAgentsListProps {
  onSelect: (agent: any) => void;
  useDbTemplates?: boolean;
}

const TemplateAgentsList: React.FC<TemplateAgentsListProps> = ({ onSelect, useDbTemplates = true }) => {
  const [dbTemplates, setDbTemplates] = useState<DbTemplateAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
  const { user, organization } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await fetchTemplateAgents();
        
      if (error) throw error;
      
      setDbTemplates(data as DbTemplateAgent[]);
      console.log("Templates fetched:", data);
      
      if (data?.length) {
        for (const template of data) {
          const { data: formFields } = await supabase
            .from("form_fields")
            .select("*")
            .eq("agent_id", template.id);
            
          console.log(`Template ${template.id} (${template.title}) has ${formFields?.length || 0} form fields`);
          if (formFields?.length) {
            console.log("Form fields:", formFields);
          }
        }
      }
      
    } catch (error: any) {
      console.error("Error fetching templates:", error);
      toast({
        variant: "destructive",
        title: "Failed to load templates",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchTemplates();
    setIsRefreshing(false);
    
    toast({
      title: "Templates refreshed",
      description: "The template list has been updated.",
    });
  };

  const handleUseTemplate = (template: DbTemplateAgent) => {
    console.log("Selected template:", template);
    console.log("Passing template to onSelect handler");
    onSelect(template);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  const renderDbTemplates = () => {
    if (dbTemplates.length === 0) {
      return (
        <div className="text-center py-8">
          <p className="text-muted-foreground">No templates available.</p>
        </div>
      );
    }

    const grouped: Record<string, DbTemplateAgent[]> = {};
    dbTemplates.forEach(template => {
      const category = template.category || "General";
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(template);
    });

    return Object.entries(grouped).map(([category, templates]) => (
      <div key={category} className="space-y-4 mb-8">
        <h2 className="text-2xl font-semibold text-gray-800">{category}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => {
            return (
              <Card 
                key={template.id} 
                className="overflow-hidden hover:shadow-md transition-shadow border-gray-200 bg-white h-full flex flex-col"
              >
                <CardHeader className="pb-2">
                  <h4 className="text-xl font-semibold text-gray-900">
                    {template.title}
                  </h4>
                </CardHeader>
                <CardContent className="flex-grow pb-3">
                  <p className="text-sm text-gray-700 line-clamp-3">
                    {template.description || "No description available."}
                  </p>
                </CardContent>
                <CardFooter className="pt-2 border-t">
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="w-full"
                    onClick={() => handleUseTemplate(template)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Use as template
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    ));
  };

  const handleCreateCPATemplate = async () => {
    if (!organization || !user) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You need to be logged in with an organization to create templates."
      });
      return;
    }
    
    setIsCreatingTemplate(true);
    
    try {
      const result = await createCPALeadGenTemplate(organization.id, user.id);
      
      if (result.error) {
        throw result.error;
      }
      
      toast({
        title: "Template Created",
        description: "CPA Lead Generation template has been created successfully."
      });
      
      await fetchTemplates();
    } catch (error: any) {
      console.error("Error creating CPA template:", error);
      toast({
        variant: "destructive",
        title: "Error Creating Template",
        description: error.message || "An unexpected error occurred."
      });
    } finally {
      setIsCreatingTemplate(false);
    }
  };

  return (
    <div className="space-y-12">
      <div className="flex justify-between items-center mb-6">
        <Button 
          variant="default"
          size="sm"
          onClick={handleCreateCPATemplate}
          disabled={isCreatingTemplate}
          className="mr-2"
        >
          <Plus className={`h-4 w-4 mr-2 ${isCreatingTemplate ? "animate-spin" : ""}`} />
          Create CPA Template
        </Button>
        
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh Templates
        </Button>
      </div>
      
      {renderDbTemplates()}
    </div>
  );
};

export default TemplateAgentsList;
