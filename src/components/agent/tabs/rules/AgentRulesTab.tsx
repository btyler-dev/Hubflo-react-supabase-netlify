import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
        .from("rules")
        .select("*")
        .eq("agent_id", agentId)
        .order("created_at", { ascending: false });
        
      if (error) throw error;
      setRules((data || []) as Rule[]);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error fetching rules",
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
    <div className="container mx-auto py-6 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <div className="text-sm text-muted-foreground">
          {!isLoading && `${rules.length} active rules`}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => handleOpenModal()} size="sm">
            <Plus className="mr-2 h-4 w-4" /> Add Rule
          </Button>
        </div>
      </div>
      
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="shadow-sm animate-pulse w-full">
              <CardContent className="h-16 mt-2"></CardContent>
            </Card>
          ))}
        </div>
      ) : rules.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>No Rules Created</CardTitle>
            <CardDescription>
              Rules allow you to define custom behaviors for this agent
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => handleOpenModal()} variant="outline" className="w-full">
              <Plus className="h-4 w-4 mr-2" /> Create Your First Rule
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3 w-full">
          {rules.map(rule => (
            <RuleCard
              key={rule.id}
              rule={rule}
              onEdit={() => handleOpenModal(rule)}
              onDelete={handleRuleDeleted}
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