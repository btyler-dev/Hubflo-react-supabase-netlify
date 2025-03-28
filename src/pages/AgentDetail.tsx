
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Pencil, ArrowLeft, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import MainLayout from "@/components/layout/MainLayout";
import { format } from "date-fns";

const AgentDetail = () => {
  const [agent, setAgent] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const fetchAgent = async () => {
      if (!id) return;

      try {
        const { data, error } = await supabase
          .from("agents")
          .select("*")
          .eq("id", id)
          .single();

        if (error) throw error;
        
        if (!data) {
          toast({
            variant: "destructive",
            title: "Agent not found",
            description: "The agent you're looking for doesn't exist.",
          });
          navigate("/agents");
          return;
        }

        setAgent(data);
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Failed to load agent",
          description: error.message || "An unexpected error occurred.",
        });
        navigate("/agents");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAgent();
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!id) return;

    try {
      const { error } = await supabase
        .from("agents")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Agent deleted",
        description: "The agent has been successfully deleted.",
      });
      navigate("/agents");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to delete agent",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsDeleteDialogOpen(false);
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-8">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => navigate("/agents")} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Agents
          </Button>
          <h1 className="text-3xl font-bold">{agent.title}</h1>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>
                  Created on {format(new Date(agent.created_at), "MMMM d, yyyy")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-medium text-sm text-muted-foreground">Description</h3>
                    <p>{agent.description || "No description provided."}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {agent.instructions && (
              <Card>
                <CardHeader>
                  <CardTitle>Instructions</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{agent.instructions}</p>
                </CardContent>
              </Card>
            )}

            {agent.restrictions && (
              <Card>
                <CardHeader>
                  <CardTitle>Restrictions</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{agent.restrictions}</p>
                </CardContent>
              </Card>
            )}

            {agent.business_overview && (
              <Card>
                <CardHeader>
                  <CardTitle>About the Business</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{agent.business_overview}</p>
                </CardContent>
              </Card>
            )}

            {agent.services_overview && (
              <Card>
                <CardHeader>
                  <CardTitle>Services Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{agent.services_overview}</p>
                </CardContent>
              </Card>
            )}

            {agent.important_instructions && (
              <Card>
                <CardHeader>
                  <CardTitle>Important Guidelines</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{agent.important_instructions}</p>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button asChild className="w-full">
                  <Link to={`/agents/${agent.id}/edit`}>
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit Agent
                  </Link>
                </Button>
                <Button 
                  variant="destructive" 
                  className="w-full" 
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Agent
                </Button>
              </CardContent>
            </Card>

            {agent.contact_info && Object.keys(agent.contact_info).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Contact Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {agent.contact_info.email && (
                      <div>
                        <h3 className="font-medium text-sm text-muted-foreground">Email</h3>
                        <p>{agent.contact_info.email}</p>
                      </div>
                    )}
                    {agent.contact_info.phone && (
                      <div>
                        <h3 className="font-medium text-sm text-muted-foreground">Phone</h3>
                        <p>{agent.contact_info.phone}</p>
                      </div>
                    )}
                    {agent.contact_info.website && (
                      <div>
                        <h3 className="font-medium text-sm text-muted-foreground">Website</h3>
                        <p>{agent.contact_info.website}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {agent.notification_email && (
              <Card>
                <CardHeader>
                  <CardTitle>Notification Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div>
                    <h3 className="font-medium text-sm text-muted-foreground">Notification Email</h3>
                    <p>{agent.notification_email}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center">
                  <div className={`h-3 w-3 rounded-full mr-2 ${agent.is_active ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span>{agent.is_active ? 'Active' : 'Inactive'}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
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
    </MainLayout>
  );
};

export default AgentDetail;
