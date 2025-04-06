
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { fetchTemplateAgents } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";

// Updated type for template agents in database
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
  const { user, organization } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Fetch templates from database
  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      
      // Check for form fields for each template
      const { data, error } = await fetchTemplateAgents();
        
      if (error) throw error;
      
      // Cast the data to conform to DbTemplateAgent type
      setDbTemplates(data as DbTemplateAgent[]);
      console.log("Templates fetched:", data);
      
      // For debugging, log form fields for each template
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

  // Handle selecting/using a template
  const handleUseTemplate = (template: DbTemplateAgent) => {
    console.log("Selected template:", template);
    console.log("Passing template to onSelect handler");
    onSelect(template);
  };

  // Render loading state
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // Function to render DB templates
  const renderDbTemplates = () => {
    if (dbTemplates.length === 0) {
      return (
        <div className="text-center py-8">
          <p className="text-muted-foreground">No templates available.</p>
        </div>
      );
    }

    // Group templates by category 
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
        <h2 className="text-2xl font-semibold text-white">{category}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {templates.map((template) => {
            const colorClass = `bg-gradient-to-br from-purple-500 to-blue-600`;
            return (
              <Card 
                key={template.id} 
                className="overflow-hidden hover:shadow-md transition-shadow border-gray-200 bg-[#2a2a2a] text-white h-full flex flex-col"
              >
                <div className={`h-1 w-full ${colorClass}`}></div>
                <CardHeader className="pb-3 flex flex-row items-center gap-4">
                  <div className="h-12 w-12 rounded-full flex items-center justify-center text-white bg-gradient-to-br from-purple-500 to-blue-600">
                    {template.agent_name?.[0] || template.title[0]}
                  </div>
                  <div>
                    <h4 className="text-xl truncate text-white font-medium">
                      {template.title}
                    </h4>
                    <p className="text-sm text-white/60">
                      {template.description?.substring(0, 60)}
                      {template.description && template.description.length > 60 ? "..." : ""}
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-sm text-white/80">
                    {template.description}
                  </p>
                </CardContent>
                <CardFooter className="pt-2 border-t border-muted/20 bg-[#323232]">
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="w-full"
                    onClick={() => handleUseTemplate(template)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Use Agent
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    ));
  };

  return (
    <div className="space-y-12">
      {renderDbTemplates()}
    </div>
  );
};

export default TemplateAgentsList;
