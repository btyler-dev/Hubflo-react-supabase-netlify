
import React from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

type TemplateAgent = {
  emoji: string;
  name: string;
  idealFor: string;
  handles: string;
  category: string;
};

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
  onSelect: (agent: TemplateAgent) => void;
}

const TemplateAgentsList: React.FC<TemplateAgentsListProps> = ({ onSelect }) => {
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
                    onClick={() => onSelect(agent)}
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
