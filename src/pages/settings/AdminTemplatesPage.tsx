import React, { useState, useEffect } from "react";
import MainLayout from "@/components/layout/MainLayout";
import AdminLayout from "@/components/settings/AdminLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, RefreshCw, Pencil, Trash2, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { 
  fetchTemplateAgents, 
  createTemplateAgent, 
  deleteTemplateAgent, 
  TemplateAgent 
} from "@/services/templateService";
import { useAuth } from "@/contexts/AuthContext";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const templateSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  agent_name: z.string().optional(),
  welcome_message: z.string().optional(),
  instructions: z.string().optional(),
  restrictions: z.string().optional(),
  general_instructions: z.string().optional(),
  general_restrictions: z.string().optional(),
  tone_of_voice: z.string().optional(),
  conversation_starters: z.string().optional(),
});

const AdminTemplatesPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateAgent | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { user, organization } = useAuth();
  
  const form = useForm<z.infer<typeof templateSchema>>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      title: "",
      description: "",
      agent_name: "",
      welcome_message: "",
      instructions: "",
      restrictions: "",
      general_instructions: "",
      general_restrictions: "",
      tone_of_voice: "",
      conversation_starters: "",
    },
  });

  const { 
    data: templateAgents, 
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['templateAgents'],
    queryFn: async () => {
      console.log("Executing templateAgents query function");
      const result = await fetchTemplateAgents();
      if (result.error) {
        console.error("Error in query function:", result.error);
        throw result.error;
      }
      console.log("Query function result:", result.data);
      return result.data || [];
    },
  });

  const createTemplateMutation = useMutation({
    mutationFn: async (values: z.infer<typeof templateSchema>) => {
      if (!user || !organization) {
        throw new Error("User or organization not found");
      }
      
      const conversation_starters = values.conversation_starters 
        ? values.conversation_starters.split('\n').filter(line => line.trim() !== '')
        : undefined;
        
      console.log("Creating template with data:", {
        ...values,
        conversation_starters,
        userId: user.id,
        organizationId: organization.id
      });
      
      return createTemplateAgent({
        title: values.title,
        description: values.description,
        agent_name: values.agent_name,
        welcome_message: values.welcome_message,
        instructions: values.instructions,
        restrictions: values.restrictions,
        general_instructions: values.general_instructions,
        general_restrictions: values.general_restrictions,
        tone_of_voice: values.tone_of_voice,
        conversation_starters
      }, user.id, organization.id);
    },
    onSuccess: (response) => {
      console.log("Template created successfully:", response);
      toast({
        title: "Template Created",
        description: "Template agent has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['templateAgents'] });
    },
    onError: (error: any) => {
      console.error("Template creation error:", error);
      toast({
        variant: "destructive",
        title: "Failed to create template",
        description: error.message || "An unexpected error occurred.",
      });
    },
  });
  
  const deleteTemplateMutation = useMutation({
    mutationFn: (id: string) => deleteTemplateAgent(id),
    onSuccess: () => {
      toast({
        title: "Template Deleted",
        description: "The template agent has been deleted successfully.",
      });
      setIsDeleteDialogOpen(false);
      setSelectedTemplate(null);
      queryClient.invalidateQueries({ queryKey: ['templateAgents'] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Failed to delete template",
        description: error.message || "An unexpected error occurred.",
      });
    },
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };
  
  const handleOpenCreateDialog = () => {
    form.reset({
      title: "",
      description: "",
      agent_name: "",
      welcome_message: "",
      instructions: "",
      restrictions: "",
      general_instructions: "",
      general_restrictions: "",
      tone_of_voice: "",
      conversation_starters: "",
    });
    setSelectedTemplate(null);
    setIsCreateDialogOpen(true);
  };
  
  const handleEditTemplate = (template: TemplateAgent) => {
    form.reset({
      title: template.title,
      description: template.description || "",
      agent_name: template.agent_name || "",
      welcome_message: template.welcome_message || "",
      instructions: template.instructions || "",
      restrictions: template.restrictions || "",
      general_instructions: template.general_instructions || "",
      general_restrictions: template.general_restrictions || "",
      tone_of_voice: template.tone_of_voice || "",
      conversation_starters: template.conversation_starters?.join('\n') || "",
    });
    setSelectedTemplate(template);
    setIsCreateDialogOpen(true);
  };
  
  const handleDeleteTemplate = (template: TemplateAgent) => {
    setSelectedTemplate(template);
    setIsDeleteDialogOpen(true);
  };
  
  const confirmDeleteTemplate = () => {
    if (selectedTemplate) {
      deleteTemplateMutation.mutate(selectedTemplate.id);
    }
  };
  
  const handleViewTemplate = (template: TemplateAgent) => {
    navigate(`/agents/${template.id}/edit`);
  };

  const handleSubmitTemplate = async (values: z.infer<typeof templateSchema>) => {
    try {
      createTemplateMutation.mutate(values);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  useEffect(() => {
    console.log("Current templates:", templateAgents);
  }, [templateAgents]);

  if (error) {
    console.error("Error loading templates:", error);
  }

  return (
    <MainLayout>
      <AdminLayout 
        title="Agent Templates" 
        description="Manage and organize agent templates for organizations"
      >
        <Tabs defaultValue="templates">
          <div className="flex justify-between items-center mb-6">
            <TabsList>
              <TabsTrigger value="templates">Templates</TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
            </TabsList>
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button size="sm" onClick={handleOpenCreateDialog}>
                <Plus className="h-4 w-4 mr-2" />
                New Template
              </Button>
            </div>
          </div>
          
          <TabsContent value="templates">
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Agent Templates</CardTitle>
                <CardDescription>
                  Browse and manage templates that organizations can use to quickly create agents
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                  </div>
                ) : templateAgents && templateAgents.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {templateAgents.map((template) => (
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
                            {template.description?.substring(0, 120)}
                            {template.description && template.description.length > 120 ? "..." : ""}
                          </p>
                        </CardContent>
                        <CardFooter className="pt-2 border-t border-muted/20 bg-[#323232] flex justify-between">
                          <div className="flex space-x-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleEditTemplate(template)}
                            >
                              <Pencil className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="text-destructive"
                              onClick={() => handleDeleteTemplate(template)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewTemplate(template)}
                          >
                            <Copy className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">
                    No templates found. Create your first template to get started.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="categories">
            <Card>
              <CardHeader>
                <CardTitle>Template Categories</CardTitle>
                <CardDescription>
                  Manage categories for organizing agent templates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center py-8 text-muted-foreground">
                  Category management coming soon
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </AdminLayout>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedTemplate ? "Edit Template" : "Create New Template"}</DialogTitle>
            <DialogDescription>
              {selectedTemplate 
                ? "Edit this template that organizations can use to quickly set up agents"
                : "Create a new agent template that organizations can use to quickly set up agents"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmitTemplate)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Template Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Customer Support Bot" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Template description and use cases" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="agent_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Agent Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Customer Support" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="tone_of_voice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tone of Voice</FormLabel>
                      <FormControl>
                        <Input placeholder="Professional and friendly" {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="welcome_message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Welcome Message</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Hello! How can I help you today?" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="instructions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instructions</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Instructions for the AI agent" 
                        {...field} 
                        value={field.value || ''} 
                        className="min-h-[100px]"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="restrictions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Restrictions</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Restrictions for the AI agent" 
                        {...field} 
                        value={field.value || ''} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="conversation_starters"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Conversation Starters</FormLabel>
                    <FormDescription>Enter one starter per line</FormDescription>
                    <FormControl>
                      <Textarea 
                        placeholder="What services do you offer?&#10;How can I contact support?&#10;What are your hours?"
                        {...field} 
                        value={field.value || ''} 
                        className="min-h-[100px]"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {selectedTemplate ? "Save Changes" : "Create Template"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this template? This action cannot be undone, and any agent created from this template will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteTemplate}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
};

export default AdminTemplatesPage;
