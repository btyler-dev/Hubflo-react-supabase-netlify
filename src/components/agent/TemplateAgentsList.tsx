
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Box, Archive, Briefcase, Store, Building, Home, Users, BookOpen, Shapes } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { fetchTemplateAgents, deleteLawPracticeTemplate } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";

type DbTemplateAgent = {
  id: string;
  title: string;
  description: string | null;
  agent_name: string | null;
  is_template: boolean;
  organization_id: string;
  category: string | null;
  banner: string | null; // Make banner optional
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
  
  useEffect(() => {
    fetchTemplates();
    
    // Delete the Law Practice template on component mount
    deleteLawPracticeTemplate().then(({data, error}) => {
      if (error) {
        console.error("Error deleting law practice template:", error);
      } else if (data) {
        console.log("Law practice template deleted successfully");
      }
    });
  }, []);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      
      const { data, error: fetchError } = await fetchTemplateAgents();
        
      if (fetchError) throw fetchError;
      
      // Cast the data to the correct type
      setDbTemplates((data || []) as unknown as DbTemplateAgent[]);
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

    // Group templates by category
    const grouped: Record<string, DbTemplateAgent[]> = {};
    dbTemplates.forEach(template => {
      const category = template.category || "General";
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(template);
    });

    // Define category icons
    const categoryIcons: Record<string, React.ReactNode> = {
      "General": <Box />,
      "CPA/Tax firms": <Archive />,
      "Law": <Briefcase />,
      "Real Estate": <Home />,
      "Retail": <Store />,
      "Healthcare": <Users />,
      "Education": <BookOpen />,
    };

    // Function to get a random color for category icon backgrounds
    const getRandomColor = (category: string) => {
      const colors = [
        'bg-blue-500',
        'bg-purple-500',
        'bg-pink-500',
        'bg-indigo-500',
        'bg-emerald-500',
        'bg-amber-500',
        'bg-rose-500',
        'bg-cyan-500',
        'bg-fuchsia-500',
        'bg-lime-500'
      ];
      
      const hash = category.split('').reduce((acc, char) => {
        return char.charCodeAt(0) + ((acc << 5) - acc);
      }, 0);
      
      return colors[Math.abs(hash) % colors.length];
    };

    return Object.entries(grouped).map(([category, templates]) => (
      <div key={category} className="space-y-4 mb-8">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full ${getRandomColor(category)} text-white flex items-center justify-center`}>
            {categoryIcons[category] || <Shapes />}
          </div>
          <h2 className="text-2xl font-semibold text-gray-800">{category}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => {
            return (
              <Card 
                key={template.id} 
                className="overflow-hidden hover:shadow-md transition-shadow border-gray-200 bg-white h-full flex flex-col"
              >
                {template.banner && (
                  <div className="w-full h-32 bg-gray-100 overflow-hidden">
                    <img 
                      src={template.banner} 
                      alt={`${template.title} banner`} 
                      className="w-full h-full object-cover rounded-lg"
                      style={{ borderRadius: "8px" }}
                    />
                  </div>
                )}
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

  return (
    <div className="space-y-12">
      {renderDbTemplates()}
    </div>
  );
};

export default TemplateAgentsList;
