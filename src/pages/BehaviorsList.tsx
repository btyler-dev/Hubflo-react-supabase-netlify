import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Plus, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import BehaviorCard from "@/components/behaviors/BehaviorCard";
import CreateBehaviorModal from "@/components/behaviors/CreateBehaviorModal";
import ExploreTemplatesModal from "@/components/behaviors/ExploreTemplatesModal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import PageHeader from "@/components/layout/PageHeader";
import { Behavior } from "@/types/behavior.types";

const BehaviorsList = () => {
  const [behaviors, setBehaviors] = useState<Behavior[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingDefaults, setIsAddingDefaults] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);
  const [editingBehavior, setEditingBehavior] = useState<Behavior | null>(null);
  const { organization } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchBehaviors();
  }, [organization?.id]);

  const fetchBehaviors = async () => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("behaviors")
        .select("*")
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });
        
      if (error) throw error;
      setBehaviors(data as Behavior[]);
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

  const handleOpenModal = (behavior: Behavior | null = null) => {
    setEditingBehavior(behavior);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBehavior(null);
  };

  const handleBehaviorCreated = (newBehavior: Behavior) => {
    setBehaviors(prev => [newBehavior, ...prev]);
    handleCloseModal();
  };

  const handleBehaviorUpdated = (updatedBehavior: Behavior) => {
    setBehaviors(prev => prev.map(behavior => 
      behavior.id === updatedBehavior.id ? updatedBehavior : behavior
    ));
    handleCloseModal();
  };

  const handleBehaviorDeleted = (behaviorId: string) => {
    setBehaviors(prev => prev.filter(behavior => behavior.id !== behaviorId));
  };

  const handleBehaviorAddedFromTemplate = (newBehavior: Behavior) => {
    setBehaviors(prev => [newBehavior, ...prev]);
    setIsTemplatesModalOpen(false);
  };

  const handleAddDefaultBehaviors = async () => {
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
      
      const { data, error } = await supabase.functions.invoke("add-default-behaviors", {
        body: { organization_id: organization.id }
      });

      if (error) throw error;

      toast({
        title: "Default behaviors added",
        description: data.message || `Successfully added default behaviors.`,
      });

      // Refresh the behaviors list
      fetchBehaviors();
    } catch (error: any) {
      console.error("Error adding default behaviors:", error);
      toast({
        variant: "destructive",
        title: "Failed to add default behaviors",
        description: error.message || "An unexpected error occurred",
      });
    } finally {
      setIsAddingDefaults(false);
    }
  };

  return (
    <MainLayout>
      <PageHeader title="Behaviors" />
      
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto py-6 max-w-4xl">
          <div className="flex justify-between items-center mb-6">
            <div className="text-sm text-muted-foreground">
              {!isLoading && `${behaviors.length} active behaviors`}
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={handleAddDefaultBehaviors} 
                disabled={isAddingDefaults}
                variant="outline"
                size="sm"
              >
                {isAddingDefaults ? "Adding..." : "Add Default Behaviors"}
              </Button>
              <Button onClick={() => setIsTemplatesModalOpen(true)} variant="outline" size="sm">
                <Search className="mr-2 h-4 w-4" /> Explore Templates
              </Button>
              <Button onClick={() => handleOpenModal()} size="sm">
                <Plus className="mr-2 h-4 w-4" /> Add Behavior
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
          ) : behaviors.length === 0 ? (
            <Card className="border-dashed">
              <CardHeader>
                <CardTitle>No Behaviors Created</CardTitle>
                <CardDescription>
                  Behaviors allow you to define custom responses for your AI agents
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button onClick={() => setIsTemplatesModalOpen(true)} variant="outline" className="flex-1">
                    <Search className="h-4 w-4 mr-2" /> Explore Templates
                  </Button>
                  <Button onClick={() => handleOpenModal()} variant="outline" className="flex-1">
                    <Plus className="h-4 w-4 mr-2" /> Create Your First Behavior
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3 w-full">
              {behaviors.map(behavior => (
                <BehaviorCard
                  key={behavior.id}
                  behavior={behavior}
                  onEdit={() => handleOpenModal(behavior)}
                  onDelete={handleBehaviorDeleted}
                  onUpdate={handleBehaviorUpdated}
                />
              ))}
            </div>
          )}

          <CreateBehaviorModal
            isOpen={isModalOpen}
            onClose={handleCloseModal}
            behavior={editingBehavior}
            onBehaviorCreated={handleBehaviorCreated}
            onBehaviorUpdated={handleBehaviorUpdated}
          />

          {organization && (
            <ExploreTemplatesModal
              isOpen={isTemplatesModalOpen}
              onClose={() => setIsTemplatesModalOpen(false)}
              agentId={undefined} // For organization-level behaviors, we don't need agent_id
              organizationId={organization.id}
              onBehaviorAdded={handleBehaviorAddedFromTemplate}
            />
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default BehaviorsList;
