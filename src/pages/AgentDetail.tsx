
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Pencil, Trash2, Eye, Mail, Globe, Phone } from "lucide-react";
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
      <div className="flex justify-center items-center min-h-screen">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center mb-6">
        <Button variant="ghost" onClick={() => navigate("/agents")} className="mr-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Agents
        </Button>
        <h1 className="text-3xl font-bold mr-4">{agent.title}</h1>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" asChild>
            <Link to={`/agents/${id}/edit`}>
              <Pencil className="h-4 w-4 mr-2" />
              Edit
            </Link>
          </Button>
          <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Agent Details</CardTitle>
            <CardDescription>
              Created on {format(new Date(agent.created_at), "MMMM d, yyyy")} • 
              {agent.is_active ? " Active" : " Inactive"}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="instructions">Instructions</TabsTrigger>
          <TabsTrigger value="business">Business</TabsTrigger>
          <TabsTrigger value="guidelines">Guidelines</TabsTrigger>
          <TabsTrigger value="contact">Contact</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">
                {agent.description || "No description provided."}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="instructions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Custom Instructions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">
                {agent.instructions || "No custom instructions provided."}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Restrictions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">
                {agent.restrictions || "No restrictions specified."}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="business" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Services Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">
                {agent.services_overview || "No services overview provided."}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Business Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">
                {agent.business_overview || "No business overview provided."}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="guidelines" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Important Guidelines</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">
                {agent.important_instructions || "No important guidelines provided."}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contact" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {agent.contact_info?.phone && (
                  <div className="flex items-center">
                    <Phone className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>{agent.contact_info.phone}</span>
                  </div>
                )}
                
                {agent.contact_info?.email && (
                  <div className="flex items-center">
                    <Mail className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>{agent.contact_info.email}</span>
                  </div>
                )}
                
                {agent.contact_info?.website && (
                  <div className="flex items-center">
                    <Globe className="h-4 w-4 mr-2 text-muted-foreground" />
                    <a href={agent.contact_info.website} target="_blank" rel="noopener noreferrer" 
                       className="text-primary hover:underline">
                      {agent.contact_info.website}
                    </a>
                  </div>
                )}

                {agent.notification_email && (
                  <div className="mt-6">
                    <h3 className="font-medium mb-2">Notification Email</h3>
                    <div className="flex items-center">
                      <Mail className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>{agent.notification_email}</span>
                    </div>
                  </div>
                )}

                {!agent.contact_info?.phone && !agent.contact_info?.email && 
                 !agent.contact_info?.website && !agent.notification_email && (
                  <p className="text-muted-foreground">No contact information provided.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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

export default AgentDetail;
