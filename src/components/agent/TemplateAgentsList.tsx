
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Building, Briefcase, Home, GraduationCap, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { fetchTemplateAgents, updateTemplateAgentBanners } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";
import { Json } from "@/integrations/supabase/types";

type DbTemplateAgent = {
  id: string;
  title: string;
  description: string | null;
  agent_name: string | null;
  is_template: boolean;
  organization_id: string;
  category: string | null;
  banner: string | null;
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
  }, []);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      
      await updateTemplateAgentBanners();
      
      const { data, error } = await fetchTemplateAgents();
        
      if (error) throw error;
      
      if (!data) {
        setDbTemplates([]);
        setIsLoading(false);
        return;
      }
      
      const templatesWithDefaults = data.map(template => ({
        ...template,
        category: template.category || "unknown",
        banner: template.banner || null
      })) as unknown as DbTemplateAgent[];
      
      setDbTemplates(templatesWithDefaults);
      console.log("Templates fetched:", templatesWithDefaults);
      
      if (data.length) {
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

  // New function to view template details
  const handleViewTemplate = async (template: DbTemplateAgent) => {
    try {
      console.log("Opening template for viewing:", template.title);
      
      // Navigate to the agent detail page
      navigate(`/agents/${template.id}`);
      
    } catch (error: any) {
      console.error("Error navigating to template:", error);
      toast({
        variant: "destructive",
        title: "Failed to open template",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  // Helper function to determine if a URL is external
  const isExternalUrl = (url: string | null): boolean => {
    if (!url) return false;
    return url.startsWith('http://') || url.startsWith('https://');
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  const getCategoryIcon = (category: string) => {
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
    
    const colorClass = colors[Math.abs(hash) % colors.length];
    
    let icon;
    switch (category.toLowerCase()) {
      case 'legal':
        icon = <Briefcase className="h-4 w-4" />;
        break;
      case 'real estate':
        icon = <Home className="h-4 w-4" />;
        break;
      case 'education':
        icon = <GraduationCap className="h-4 w-4" />;
        break;
      case 'healthcare':
        icon = <Heart className="h-4 w-4" />;
        break;
      case 'cpa/tax firms':
        icon = <Building className="h-4 w-4" />;
        break;
      default:
        icon = <Building className="h-4 w-4" />;
    }
    
    return (
      <div className={`${colorClass} w-8 h-8 rounded-full flex items-center justify-center text-white`}>
        {icon}
      </div>
    );
  };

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
        <div className="flex items-center gap-2">
          {getCategoryIcon(category)}
          <h2 className="text-2xl font-semibold text-gray-800">{category}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => {
            return (
              <Card 
                key={template.id} 
                className="overflow-hidden hover:shadow-md transition-shadow border-gray-200 bg-white h-full flex flex-col cursor-pointer"
                onClick={() => handleViewTemplate(template)}
              >
                {template.banner && (
                  <div className="w-full h-48 overflow-hidden">
                    <img 
                      src={isExternalUrl(template.banner) ? template.banner : template.banner} 
                      alt={template.title} 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        console.error("Image failed to load:", template.banner);
                        // Set a fallback image or hide the element
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                      }} 
                    />
                  </div>
                )}
                <CardHeader className="pb-0">
                  <h4 className="text-xl font-semibold text-gray-900">
                    {template.title}
                  </h4>
                </CardHeader>
                <CardContent className="flex-grow pb-3 pt-0">
                  <p className="text-sm text-gray-500 line-clamp-3">
                    {template.description || "No description available."}
                  </p>
                </CardContent>
                <CardFooter className="pt-2 border-t flex gap-2">
                  <Button 
                    variant="default" 
                    size="sm"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent card click
                      handleViewTemplate(template);
                    }}
                  >
                    View & Configure
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent card click
                      handleUseTemplate(template);
                    }}
                  >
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
