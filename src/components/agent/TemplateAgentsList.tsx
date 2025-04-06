
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { TemplateAgent } from "@/services/templateService";

// Type for hardcoded template agents
interface HardcodedTemplateAgent {
  emoji: string;
  name: string;
  idealFor: string;
  handles: string;
  category: string;
}

// Just one law template
const templateAgents: { category: string; agents: HardcodedTemplateAgent[]; gradient: string }[] = [
  {
    category: "Law Firms",
    gradient: "from-purple-500 to-blue-600",
    agents: [
      {
        emoji: "🏛️",
        name: "General Law Practice Bot",
        idealFor: "Solo/multi-discipline law firms",
        handles: "Intake for multiple case types, basic legal FAQs, doc requests",
        category: "law"
      }
    ]
  }
];

interface TemplateAgentsListProps {
  onSelect: (agent: any) => void;
  useDbTemplates?: boolean;
}

const TemplateAgentsList: React.FC<TemplateAgentsListProps> = ({ onSelect, useDbTemplates = true }) => {
  const [dbTemplates, setDbTemplates] = useState<TemplateAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, organization } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Fetch templates from database if enabled
  useEffect(() => {
    if (useDbTemplates) {
      fetchTemplates();
    } else {
      setIsLoading(false);
    }
  }, [useDbTemplates]);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .eq("is_template", true)
        .order("title");
        
      if (error) throw error;
      
      // Ensure the data conforms to TemplateAgent type
      setDbTemplates(data as TemplateAgent[]);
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
  const handleUseTemplate = async (template: TemplateAgent | HardcodedTemplateAgent, isDbTemplate: boolean = false) => {
    if (!user || !organization) {
      toast({
        variant: "destructive",
        title: "Authentication Required",
        description: "You must be logged in to use templates.",
      });
      return;
    }

    try {
      if (isDbTemplate) {
        // Navigate to create page with template data to create a new agent
        navigate("/agents/create", { state: { templateData: template } });
      } else {
        // Convert hardcoded template to DB template first
        const { data, error } = await supabase
          .from("agents")
          .insert({
            title: (template as HardcodedTemplateAgent).name,
            description: `${(template as HardcodedTemplateAgent).idealFor} - ${(template as HardcodedTemplateAgent).handles}`,
            agent_name: (template as HardcodedTemplateAgent).name,
            category: (template as HardcodedTemplateAgent).category || 'law',
            is_template: true,
            organization_id: organization.id,
            created_by: user.id,
            is_active: true,
          })
          .select()
          .single();
          
        if (error) throw error;
        
        // Then navigate to create page with this newly created template
        navigate("/agents/create", { state: { templateData: data } });
      }
      
      onSelect(isDbTemplate ? template : { name: (template as HardcodedTemplateAgent).name });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to use template",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  // Function to render DB templates
  const renderDbTemplates = () => {
    if (dbTemplates.length === 0) {
      return (
        <div className="text-center py-8">
          <p className="text-muted-foreground">No templates available.</p>
        </div>
      );
    }

    // Group templates by category (using description for now, could be improved)
    const grouped: Record<string, TemplateAgent[]> = {};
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card 
              key={template.id} 
              className="overflow-hidden hover:shadow-md transition-shadow border-muted/50 bg-[#2a2a2a] text-white h-full flex flex-col"
            >
              <CardHeader className="pb-2">
                <div className="flex items-start">
                  <div className="h-12 w-12 flex items-center justify-center text-4xl bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl mr-4">
                    {template.agent_name?.[0] || template.title[0]}
                  </div>
                  <div>
                    <CardTitle className="text-lg md:text-xl text-white">
                      {template.title}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {template.description?.substring(0, 60)}
                      {template.description && template.description.length > 60 ? "..." : ""}
                    </p>
                  </div>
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
                  onClick={() => handleUseTemplate(template, true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Use Agent
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    ));
  };

  // Render loading state
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // Render DB templates if available, otherwise fallback to hardcoded templates
  if (useDbTemplates && dbTemplates.length > 0) {
    return renderDbTemplates();
  }

  // Fallback to hardcoded templates
  return (
    <div className="space-y-12">
      {templateAgents.map((category) => (
        <div key={category.category} className="space-y-4">
          <h2 className="text-2xl font-semibold text-white">{category.category}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {category.agents.map((agent) => (
              <Card 
                key={agent.name} 
                className="overflow-hidden hover:shadow-md transition-shadow border-muted/50 bg-[#2a2a2a] text-white h-full flex flex-col"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start">
                    <div className={`h-12 w-12 flex items-center justify-center text-4xl bg-gradient-to-br ${category.gradient} rounded-xl mr-4`}>
                      {agent.emoji}
                    </div>
                    <div>
                      <CardTitle className="text-lg md:text-xl text-white">
                        {agent.name}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {agent.idealFor}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-sm text-white/80">
                    {agent.handles}
                  </p>
                </CardContent>
                <CardFooter className="pt-2 border-t border-muted/20 bg-[#323232]">
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="w-full"
                    onClick={() => handleUseTemplate(agent)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Use Agent
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default TemplateAgentsList;
