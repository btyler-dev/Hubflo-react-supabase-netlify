import React, { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Building, Briefcase, Home, GraduationCap, Heart, BarChart, ClipboardList, LifeBuoy, DollarSign, FileText, Shield, Umbrella, Search, ClipboardCheck, MessageCircle, WrenchIcon, Server, Target, Compass, Layout, PenTool, Key } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { fetchTemplateAgents, updateTemplateAgentBanners } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/types/database.types";
import { Input } from "@/components/ui/input";

import { getConsistentColor } from "@/lib/utils";

interface TemplateAgentsListProps {
  onSelect: (agent: Tables<"agents">) => void;
  useDbTemplates?: boolean;
}

const TemplateAgentsList: React.FC<TemplateAgentsListProps> = ({
  onSelect,
  useDbTemplates = true
}) => {
  const [allTemplates, setAllTemplates] = useState<Tables<"agents">[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<Tables<"agents">[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const {
    user,
    organization
  } = useAuth();
  const {
    toast
  } = useToast();
  const navigate = useNavigate();

  // Only fetch templates once on component mount
  useEffect(() => {
    fetchTemplates();
  }, []);

  // Filter templates locally when search term changes
  useEffect(() => {
    filterTemplates();
  }, [searchTerm, allTemplates]);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      await updateTemplateAgentBanners();
      console.log("[TemplateAgentsList] Fetching all template agents");

      const { data, error } = await fetchTemplateAgents({ is_template: true });
      console.log("[TemplateAgentsList] fetchTemplateAgents result:", { dataCount: data?.length, error });

      if (error) throw error;
      if (!data) {
        setAllTemplates([]);
        setFilteredTemplates([]);
        setIsLoading(false);
        return;
      }

      const templatesWithDefaults = data.map((template: Partial<Tables<"agents">>) => ({
        ...template,
        category: template.category || "unknown",
        banner: template.banner || null
      })) as Tables<"agents">[];

      setAllTemplates(templatesWithDefaults);
      setFilteredTemplates(templatesWithDefaults);
      console.log("[TemplateAgentsList] Templates fetched:", templatesWithDefaults);
    } catch (error: Error | unknown) {
      console.error("[TemplateAgentsList] Error fetching templates:", error);
      toast({
        variant: "destructive",
        title: "Failed to load templates",
        description: error instanceof Error ? error.message : "An unexpected error occurred."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filterTemplates = () => {
    if (!searchTerm.trim()) {
      setFilteredTemplates(allTemplates);
      return;
    }

    const term = searchTerm.toLowerCase().trim();
    const filtered = allTemplates.filter(template => {
      const titleMatch = template.title?.toLowerCase().includes(term);
      const descMatch = template.description?.toLowerCase().includes(term);
      const categoryMatch = template.category?.toLowerCase().includes(term);

      return titleMatch || descMatch || categoryMatch;
    });

    setFilteredTemplates(filtered);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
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

  // Map of icon names to Lucide components
  const iconMap: Record<string, React.ReactNode> = {
    "BarChart": <BarChart className="w-6 h-6" />,
    "ClipboardList": <ClipboardList className="w-6 h-6" />,
    "LifeBuoy": <LifeBuoy className="w-6 h-6" />,
    "DollarSign": <DollarSign className="w-6 h-6" />,
    "FileText": <FileText className="w-6 h-6" />,
    "Shield": <Shield className="w-6 h-6" />,
    "Umbrella": <Umbrella className="w-6 h-6" />,
    "Search": <Search className="w-6 h-6" />,
    "ClipboardCheck": <ClipboardCheck className="w-6 h-6" />,
    "MessageCircle": <MessageCircle className="w-6 h-6" />,
    "Tool": <WrenchIcon className="w-6 h-6" />,
    "Server": <Server className="w-6 h-6" />,
    "Target": <Target className="w-6 h-6" />,
    "Compass": <Compass className="w-6 h-6" />,
    "Home": <Home className="w-6 h-6" />,
    "Layout": <Layout className="w-6 h-6" />,
    "PenTool": <PenTool className="w-6 h-6" />,
    "Building": <Building className="w-6 h-6" />,
    "Briefcase": <Briefcase className="w-6 h-6" />,
    "GraduationCap": <GraduationCap className="w-6 h-6" />,
    "Heart": <Heart className="w-6 h-6" />,
  };

  // Get the Lucide icon based on avatar_url
  const getTemplateIcon = (template: Tables<"agents">) => {
    const iconName = template.avatar_url;
    const bgColors: Record<string, string> = {
      "BarChart": "bg-blue-50",
      "ClipboardList": "bg-green-50",
      "LifeBuoy": "bg-yellow-50",
      "DollarSign": "bg-purple-50",
      "FileText": "bg-red-50",
      "Shield": "bg-pink-50",
      "Umbrella": "bg-indigo-50",
      "Search": "bg-orange-50",
      "ClipboardCheck": "bg-cyan-50",
      "MessageCircle": "bg-teal-50",
      "Tool": "bg-lime-50",
      "Server": "bg-emerald-50",
      "Target": "bg-amber-50",
      "Compass": "bg-yellow-50",
      "Home": "bg-orange-50",
      "Layout": "bg-cyan-50",
      "PenTool": "bg-indigo-50",
      "Building": "bg-blue-50",
      "Briefcase": "bg-purple-50",
      "GraduationCap": "bg-green-50",
      "Heart": "bg-red-50",
    };

    // Default color if icon not in the map
    const bgColor = iconName && bgColors[iconName] ? bgColors[iconName] : "bg-gray-50";

    return (
      <div className={`w-10 h-10 ${bgColor} rounded-lg flex items-center justify-center p-1`}>
        {iconName && iconMap[iconName] ? (
          iconMap[iconName]
        ) : (
          <Building className="w-6 h-6 text-gray-500" /> // Default fallback icon
        )}
      </div>
    );
  };

  // Get an icon for the category header
  const getCategoryIcon = (category: string) => {
    // Map categories to specific icons
    const categoryIcons: Record<string, React.ReactNode> = {
      "CPA/Accounting Firms": <BarChart className="w-6 h-6" />,
      "Financial Advisory": <DollarSign className="w-6 h-6" />,
      "Insurance": <Shield className="w-6 h-6" />,
      "Real Estate": <Home className="w-6 h-6" />,
      "Property Management": <Key className="w-6 h-6" />,
      "IT & Tech Agencies": <Server className="w-6 h-6" />,
      "Coaching/Consulting": <Target className="w-6 h-6" />,
      "Architecture & Design": <PenTool className="w-6 h-6" />,
      "Legal": <Briefcase className="w-6 h-6" />,
      "Education": <GraduationCap className="w-6 h-6" />,
      "Healthcare": <Heart className="w-6 h-6" />,
    };

    // Normalize category name for matching
    const normalizedCategory = category.toLowerCase().trim();

    // Try to find a matching icon
    for (const [key, icon] of Object.entries(categoryIcons)) {
      if (normalizedCategory.includes(key.toLowerCase())) {
        return (
          <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center p-1">
            {icon}
          </div>
        );
      }
    }

    // Default icon if no match found
    return (
      <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center p-1">
        <Building className="w-6 h-6 text-gray-500" />
      </div>
    );
  };

  const renderTemplates = () => {
    return (
      <>
        {/* Search input */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              className="pl-9"
              placeholder="Search templates..."
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {searchTerm
                ? `No templates matching "${searchTerm}"`
                : "No templates available."}
            </p>
          </div>
        ) : (
          // Group and render templates
          Object.entries(
            filteredTemplates.reduce((grouped: Record<string, Tables<"agents">[]>, template) => {
              const category = template.category || "General";
              if (!grouped[category]) {
                grouped[category] = [];
              }
              grouped[category].push(template);
              return grouped;
            }, {})
          ).map(([category, templates]) => (
            <div key={category} className="space-y-4 mb-8">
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
                  </Card>
                })}
              </div>
            </div>
          ))
        )}
      </>
    );
  };

  return <div className="space-y-12">
    {renderTemplates()}
  </div>;
};

export default TemplateAgentsList;
