
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import RuleCard from "@/components/rules/RuleCard";
import CreateRuleModal from "@/components/rules/CreateRuleModal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface Rule {
  id: string;
  when_condition: string;
  then_action: string;
  created_at: string;
  organization_id: string;
}

const RulesList = () => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingDefaults, setIsAddingDefaults] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const { organization } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchRules();
  }, [organization?.id]);

  const fetchRules = async () => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("rules")
        .select("*")
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });
        
      if (error) throw error;
      setRules(data as Rule[]);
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

  const handleAddDefaultRules = async () => {
    if (!organization?.id) {
      toast({
        variant: "destructive",
        title: "Organization not found",
        description: "Please refresh the page and try again.",
      });
      return;
    }

    try {
      setIsAddingDefaults(true);
      
      const { data, error } = await supabase.functions.invoke("add-default-rules", {
        body: { organization_id: organization.id }
      });

      if (error) throw error;

      toast({
        title: "Default rules added",
        description: data.message || `Successfully added default rules.`,
      });

      // Refresh the rules list
      fetchRules();
    } catch (error: any) {
      console.error("Error adding default rules:", error);
      toast({
        variant: "destructive",
        title: "Failed to add default rules",
        description: error.message || "An unexpected error occurred",
      });
    } finally {
      setIsAddingDefaults(false);
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-6 max-w-4xl">
        <div className="modern-page-header flex flex-col">
          <h1 className="modern-page-title">Rules</h1>
          <p className="text-muted-foreground mb-6">
            Define strict behavioral guidelines for your AI agents. Rules help control how agents respond in specific situations.
          </p>
          <div className="flex justify-end gap-2">
            <Button 
              onClick={handleAddDefaultRules} 
              disabled={isAddingDefaults}
              variant="outline"
              className="flex items-center gap-1"
            >
              {isAddingDefaults ? "Adding..." : "Add Default Rules"}
            </Button>
            <Button onClick={() => handleOpenModal()} className="flex items-center gap-1">
              <Plus className="h-4 w-4" /> Add Rule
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
                Rules allow you to define custom behaviors for your AI agents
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
          onRuleCreated={handleRuleCreated}
          onRuleUpdated={handleRuleUpdated}
        />
      </div>
    </MainLayout>
  );
};

export default RulesList;
