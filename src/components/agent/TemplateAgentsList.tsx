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

  // Array of different pixel art icons to use
  const pixelIcons = [
    "https://res.cloudinary.com/ddi1j0o7w/image/upload/v1726078035/pixel-robot-icon_f7ykgp.png", // Robot
    "https://art.pixilart.com/sr2712ab33f722a.png", // Blue character
    "https://art.pixilart.com/12c33aa33bda124.png", // Robot face
    "https://art.pixilart.com/7bf9976d0fee02d.gif", // Pixel ghost
    "https://art.pixilart.com/73fc95d5c01dac3.png", // Pixel cat
    "https://art.pixilart.com/b55e86e9b9c9ad9.png", // Pixel dog
    "https://art.pixilart.com/f9d58a2b5fc4d60.png", // Pixel duck
    "https://art.pixilart.com/0fd2939bb5be5da.png", // Pixel slime
  ];

  // Get a consistent icon based on the template id or category
  const getTemplateIcon = (template: Tables<"agents">) => {
    // Generate a numeric hash from the template id to consistently select the same icon for the same template
    const hash = template.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const iconIndex = hash % pixelIcons.length;
    const iconSrc = pixelIcons[iconIndex];

    const bgColors = [
      "bg-blue-50", "bg-green-50", "bg-yellow-50", "bg-purple-50",
      "bg-red-50", "bg-pink-50", "bg-indigo-50", "bg-gray-50"
    ];
    const bgColor = bgColors[hash % bgColors.length];

    return (
      <div className={`w-10 h-10 ${bgColor} rounded-lg flex items-center justify-center p-1`}>
        <img
          src={iconSrc}
          alt="Template icon"
          className="w-full h-full object-contain"
          onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
            console.error("Icon failed to load");
            const target = e.target as HTMLImageElement;
            // If the icon fails, use an emoji based on the template category
            const emojiMap: { [key: string]: string } = {
              'legal': '⚖️',
              'real estate': '🏠',
              'education': '🎓',
              'healthcare': '❤️',
              'cpa/tax firms': '📊',
              'general': '🤖'
            };

            const category = template.category?.toLowerCase() || 'general';
            const emoji = emojiMap[category] || '🤖';

            target.src = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'><text x='50%' y='50%' font-size='24' text-anchor='middle' dominant-baseline='middle'>${emoji}</text></svg>`;
            target.onerror = null; // Prevent infinite loop
          }}
        />
      </div>
    );
  };

  // Get an icon for the category header
  const getCategoryIcon = (category: string) => {
    // Map categories to specific icons
    const categoryIcons: { [key: string]: string } = {
      'legal': pixelIcons[1],
      'real estate': pixelIcons[2],
      'education': pixelIcons[3],
      'healthcare': pixelIcons[4],
      'cpa/tax firms': pixelIcons[5],
    };

    const iconSrc = categoryIcons[category.toLowerCase()] || pixelIcons[0];

    return (
      <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center p-1">
        <img
          src={iconSrc}
          alt={`${category} icon`}
          className="w-full h-full object-contain"
          onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
            console.error("Category icon failed to load");
            const target = e.target as HTMLImageElement;

            // Map categories to emojis
            const emojiMap: { [key: string]: string } = {
              'legal': '⚖️',
              'real estate': '🏠',
              'education': '🎓',
              'healthcare': '❤️',
              'cpa/tax firms': '📊',
              'general': '🤖'
            };

            const emoji = emojiMap[category.toLowerCase()] || '📁';

            target.src = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'><text x='50%' y='50%' font-size='24' text-anchor='middle' dominant-baseline='middle'>${emoji}</text></svg>`;
            target.onerror = null;
          }}
        />
      </div>
    );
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
      <div className="flex items-center gap-2 mb-4">
        {getCategoryIcon(category)}
        <h2 className="text-xl font-semibold text-gray-800">{category}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map(template => {
          return <Card
            key={template.id}
            className="overflow-hidden transition-all duration-200 border border-gray-200 bg-white hover:shadow-lg rounded-xl cursor-pointer relative"
            onClick={(e) => {
              // If the click wasn't on the button, navigate
              if (!(e.target as HTMLElement).closest('button')) {
                handleViewTemplate(template);
              }
            }}
          >
            <div className="px-5 py-5">
              <div className="flex items-start mb-3">
                {getTemplateIcon(template)}
                <p className="text-base font-semibold text-gray-900 ml-2 mt-1">
                  {template.title}
                </p>
              </div>
              <div className="text-sm text-gray-600 mb-4 min-h-[40px]">
                {template.description || "No description available."}
              </div>
              <div className="relative z-10">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full rounded-lg border border-gray-300 bg-white hover:bg-gray-100 text-gray-800 font-medium h-10 mt-2 transition-colors"
                  onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleUseTemplate(template);
                  }}
                >
                  Use template
                </Button>
              </div>
            </div>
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
