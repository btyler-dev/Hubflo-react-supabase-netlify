
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Pencil, Trash2, Plus, Building, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const AgentList = () => {
  const [agents, setAgents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteAgentId, setDeleteAgentId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { user, organization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const fetchAgents = async () => {
    if (!user || !organization) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAgents(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to load agents",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, [user, organization]);

  const handleDelete = async () => {
    if (!deleteAgentId) return;

    try {
      const { error } = await supabase
        .from("agents")
        .delete()
        .eq("id", deleteAgentId);

      if (error) throw error;

      setAgents(agents.filter(agent => agent.id !== deleteAgentId));
      toast({
        title: "Agent deleted",
        description: "The agent has been successfully deleted.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to delete agent",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setDeleteAgentId(null);
      setIsDeleteDialogOpen(false);
    }
  };

  const openDeleteDialog = (id: string) => {
    setDeleteAgentId(id);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">AI Agents</h1>
        <Button onClick={() => navigate("/agents/create")}>
          <Plus className="mr-2 h-4 w-4" />
          Create New Agent
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      ) : agents.length === 0 ? (
        <Card className="bg-muted/50">
          <CardContent className="py-12 flex flex-col items-center justify-center">
            <Building className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No agents yet</h3>
            <p className="text-muted-foreground mb-6 text-center max-w-md">
              Create your first AI agent to help automate customer interactions and provide valuable assistance.
            </p>
            <Button onClick={() => navigate("/agents/create")}>
              <Plus className="mr-2 h-4 w-4" />
              Create Your First Agent
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <Card key={agent.id} className="overflow-hidden hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl truncate">{agent.title}</CardTitle>
                <CardDescription className="text-sm">
                  Created {format(new Date(agent.created_at), "MMM d, yyyy")}
                </CardDescription>
              </CardHeader>
              <CardContent className="h-24 overflow-hidden">
                <p className="text-sm text-muted-foreground line-clamp-4">
                  {agent.description || "No description provided."}
                </p>
              </CardContent>
              <CardFooter className="flex justify-between pt-3 border-t bg-muted/20">
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/agents/${agent.id}`}>
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Link>
                </Button>
                <div className="flex space-x-1">
                  <Button variant="ghost" size="sm" onClick={() => navigate(`/agents/${agent.id}/edit`)}>
                    <Pencil className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openDeleteDialog(agent.id)}>
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Agent</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this agent? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgentList;
