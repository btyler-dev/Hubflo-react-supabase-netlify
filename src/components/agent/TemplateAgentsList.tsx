import React, { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Building, Briefcase, Home, GraduationCap, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { fetchTemplateAgents, updateTemplateAgentBanners } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/types/database.types";

import { getConsistentColor } from "@/lib/utils";

interface TemplateAgentsListProps {
  onSelect: (agent: Tables<"agents">) => void;
  useDbTemplates?: boolean;
}

const TemplateAgentsList: React.FC<TemplateAgentsListProps> = ({
  onSelect,
  useDbTemplates = true
}) => {
  const [dbTemplates, setDbTemplates] = useState<Tables<"agents">[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const {
    user,
    organization
  } = useAuth();
  const {
    toast
  } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      await updateTemplateAgentBanners();
      const {
        data,
        error
      } = await fetchTemplateAgents();
      if (error) throw error;
      if (!data) {
        setDbTemplates([]);
        setIsLoading(false);
        return;
      }
      const templatesWithDefaults = data.map((template: Partial<Tables<"agents">>) => ({
        ...template,
        category: template.category || "unknown",
        banner: template.banner || null
      })) as Tables<"agents">[];
      setDbTemplates(templatesWithDefaults);
      console.log("Templates fetched:", templatesWithDefaults);
      if (data.length) {
        for (const template of data) {
          const {
            data: formFields
          } = await supabase.from("form_fields").select("*").eq("agent_id", template.id);
          console.log(`Template ${template.id} (${template.title}) has ${formFields?.length || 0} form fields`);
          if (formFields?.length) {
            console.log("Form fields:", formFields);
          }
        }
      }
    } catch (error: Error | unknown) {
      console.error("Error fetching templates:", error);
      toast({
        variant: "destructive",
        title: "Failed to load templates",
        description: error instanceof Error ? error.message : "An unexpected error occurred."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseTemplate = (template: Tables<"agents">) => {
    console.log("Selected template:", template);
    console.log("Passing template to onSelect handler");
    onSelect(template);
  };

  const handleViewTemplate = (template: Tables<"agents">) => {
    console.log("Opening template for viewing:", template.title);
    navigate(`/agents/${template.id}`);
  };

  const isExternalUrl = (url: string | null): boolean => {
    if (!url) return false;
    return url.startsWith('http://') || url.startsWith('https://');
  };

  if (isLoading) {
    return <div className="flex justify-center py-12">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
    </div>;
  }

  const getCategoryIcon = (category: string) => {
    const colorClass = getConsistentColor(category);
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
    return <div className={`${colorClass} w-8 h-8 rounded-full flex items-center justify-center text-white`}>
      {icon}
    </div>;
  };

  const renderDbTemplates = () => {
    if (dbTemplates.length === 0) {
      return <div className="text-center py-8">
        <p className="text-muted-foreground">No templates available.</p>
      </div>;
    }
    const grouped: Record<string, Tables<"agents">[]> = {};
    dbTemplates.forEach(template => {
      const category = template.category || "General";
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(template);
    });
    return Object.entries(grouped).map(([category, templates]) => <div key={category} className="space-y-4 mb-8">
      <div className="flex items-center gap-2">
        {getCategoryIcon(category)}
        <h2 className="text-2xl font-semibold text-gray-800">{category}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map(template => {
          return <Card key={template.id} className="overflow-hidden hover:shadow-md transition-shadow border-gray-200 bg-white cursor-pointer hover:bg-white flex flex-col" onClick={() => handleViewTemplate(template)}>
            {template.banner && <div className="relative w-full h-[100px] overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-t from-white to-transparent z-10"></div>
              <img src={isExternalUrl(template.banner) ? template.banner : template.banner} alt={template.title} className="w-full h-full object-cover" onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                console.error("Image failed to load:", template.banner);
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
              }} />
            </div>}
            <CardHeader className="pb-2 pt-4 px-4 flex-grow">
              <p className="text-[16px] font-semibold text-gray-900">
                {template.title}
              </p>
              <div className="mt-2 text-sm text-gray-600 min-h-[60px]">
                {template.description || "No description available."}
              </div>
            </CardHeader>

            <CardFooter className="pt-3 border-t flex gap-2 px-4 pb-4 mt-auto">
              <Button variant="outline" size="sm" className="flex-1 h-9" onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                e.stopPropagation(); // Prevent card click
                handleUseTemplate(template);
              }}>
                Use as template
              </Button>
            </CardFooter>
          </Card>;
        })}
      </div>
    </div>);
  };

  return <div className="space-y-12">
    {renderDbTemplates()}
  </div>;
};

export default TemplateAgentsList;
