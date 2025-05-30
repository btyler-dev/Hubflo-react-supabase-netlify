import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Plus, Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoBanner } from "@/components/ui/info-banner";
import RuleCard from "@/components/rules/RuleCard";
import CreateRuleModal from "@/components/rules/CreateRuleModal";
import { Rule } from "@/pages/RulesList";

interface AgentRulesTabProps {
  agentId: string;
}

const AgentRulesTab = ({ agentId }: AgentRulesTabProps) => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchRules();
  }, [agentId]);

  const fetchRules = async () => {
    if (!agentId) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("behaviors")
        .select("*")
        .eq("agent_id", agentId)
        .order("created_at", { ascending: false });
        
      if (error) throw error;
      setRules((data || []) as Rule[]);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error fetching behaviors",
        description: error.message || "An unexpected error occurred",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (rule: Rule | null = null) => {
    setEditingRule(rule);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingRule(null);
  };

  const handleRuleCreated = (newRule: Rule) => {
    setRules(prev => [newRule, ...prev]);
    handleCloseModal();
  };

  const handleRuleUpdated = (updatedRule: Rule) => {
    setRules(prev => prev.map(rule => 
      rule.id === updatedRule.id ? updatedRule : rule
    ));
    handleCloseModal();
  };

  const handleRuleDeleted = (ruleId: string) => {
    setRules(prev => prev.filter(rule => rule.id !== ruleId));
  };

  return (
    <div className="space-y-6 py-2">
      <InfoBanner>
        Behaviors help your agent respond consistently in different situations. 
        They're entirely optional and can be added at any time.
      </InfoBanner>
      
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-medium">Behaviors</h3>
        <Button onClick={() => handleOpenModal()} size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Behavior
        </Button>
      </div>
      
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="shadow-sm animate-pulse w-full">
              <CardContent className="h-16"></CardContent>
            </Card>
          ))}
        </div>
      ) : rules.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center p-8 border border-dashed rounded-lg bg-background">
          <div className="h-20 w-20 rounded-full flex items-center justify-center bg-muted mb-6">
            <Plus className="h-10 w-10 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium mb-2">No behaviors to define agent responses</h3>
          <Button onClick={() => handleOpenModal()}>
            <Plus className="mr-2 h-4 w-4" /> Add Behavior
          </Button>
        </div>
      ) : (
        <div className="space-y-3 w-full">
          {rules.map(rule => (
            <RuleCard
              key={rule.id}
              rule={rule}
              onEdit={() => handleOpenModal(rule)}
              onDelete={handleRuleDeleted}
              onUpdate={handleRuleUpdated}
            />
          ))}
        </div>
      )}

      <CreateRuleModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        rule={editingRule}
        agentId={agentId}
        onRuleCreated={handleRuleCreated}
        onRuleUpdated={handleRuleUpdated}
      />
    </div>
  );
};

export default AgentRulesTab; 