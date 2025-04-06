
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { createAgentFromTemplate, convertHardcodedTemplateToDb } from "@/services/templateService";
import { useToast } from "@/hooks/use-toast";

// Type for template agents in database
type DbTemplateAgent = {
  id: string;
  title: string;
  description: string | null;
  agent_name: string | null;
  is_template: boolean;
  organization_id: string;
  [key: string]: any;
};

// Type for hardcoded template agents
type TemplateAgent = {
  emoji: string;
  name: string;
  idealFor: string;
  handles: string;
  category: string;
};

// Hardcoded templates as fallback
const templateAgents: { category: string; agents: TemplateAgent[]; gradient: string }[] = [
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
      },
      {
        emoji: "⚖️",
        name: "Litigation Assistant",
        idealFor: "Civil & commercial litigation firms",
        handles: "Timeline updates, motion stages, hearings, court dates, filings",
        category: "law"
      },
      {
        emoji: "🌎",
        name: "Immigration Case Assistant",
        idealFor: "Immigration-focused firms",
        handles: "Visa-type specific questions, doc checklist, timelines",
        category: "law"
      },
      {
        emoji: "💍",
        name: "Family Law Concierge",
        idealFor: "Divorce, custody, adoption firms",
        handles: "Sensitive tone, stage tracking, support docs, legal terms",
        category: "law"
      },
      {
        emoji: "🚗",
        name: "Personal Injury Intake Bot",
        idealFor: "PI firms focused on intake volume",
        handles: "Symptom/case detail capture, FAQs, doc guidance",
        category: "law"
      }
    ]
  },
  {
    category: "CPA / Accounting Firms",
    gradient: "from-emerald-500 to-teal-600",
    agents: [
      {
        emoji: "🧾",
        name: "Tax Season Assistant",
        idealFor: "Individual and business tax prep",
        handles: "\"What forms do I need?\", deadlines, doc checklists, refund info",
        category: "accounting"
      },
      {
        emoji: "📊",
        name: "Bookkeeping Assistant",
        idealFor: "Bookkeeping / outsourced CFO firms",
        handles: "Upload receipts, monthly report explanations, Xero/QuickBooks Qs",
        category: "accounting"
      },
      {
        emoji: "🧠",
        name: "Client Onboarding Agent",
        idealFor: "General CPA firms",
        handles: "Collects entity info, deadlines, team contacts, services explained",
        category: "accounting"
      },
      {
        emoji: "💸",
        name: "Invoicing & Payments Agent",
        idealFor: "Firms with recurring clients",
        handles: "Explains invoices, charges, payment schedule",
        category: "accounting"
      }
    ]
  },
  {
    category: "Financial Advisory & Wealth Management",
    gradient: "from-amber-500 to-orange-600",
    agents: [
      {
        emoji: "👤",
        name: "Client Relationship Agent",
        idealFor: "All advisory firms",
        handles: "Portfolio FAQs, market explainer, doc requests, performance summary",
        category: "finance"
      },
      {
        emoji: "📈",
        name: "Quarterly Review Assistant",
        idealFor: "Firms with review cycles",
        handles: "Translates PDF reports into human-speak, tracks goals & changes",
        category: "finance"
      },
      {
        emoji: "🧭",
        name: "Planning & Onboarding Agent",
        idealFor: "New clients / prospects",
        handles: "Captures financial goals, current assets, risk profile, uploads needed",
        category: "finance"
      }
    ]
  }
];

interface TemplateAgentsListProps {
  onSelect: (agent: any) => void;
  useDbTemplates?: boolean;
}

const TemplateAgentsList: React.FC<TemplateAgentsListProps> = ({ onSelect, useDbTemplates = true }) => {
  const [dbTemplates, setDbTemplates] = useState<DbTemplateAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, organization } = useAuth();
  const { toast } = useToast();
  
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
      
      setDbTemplates(data || []);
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
  const handleUseTemplate = async (template: any, isDbTemplate: boolean = false) => {
    if (!user || !organization) {
      toast({
        variant: "destructive",
        title: "Authentication Required",
        description: "You must be logged in to use templates.",
      });
      return;
    }

    try {
      let result;
      
      if (isDbTemplate) {
        // Use database template
        result = await createAgentFromTemplate(template, organization.id, user.id);
      } else {
        // Convert hardcoded template to agent
        result = await convertHardcodedTemplateToDb(template, organization.id, user.id);
      }

      if (result.error) throw result.error;
      
      onSelect(isDbTemplate ? template : { name: template.name });
      
      toast({
        title: "Agent Created",
        description: `${template.title || template.name} has been added to your agents.`,
      });
      
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to create agent",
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
