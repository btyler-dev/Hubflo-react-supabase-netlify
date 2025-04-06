import React, { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import AdminLayout from "@/components/settings/AdminLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import TemplateTable from "@/components/templates/TemplateTable";
import TemplateDialog from "@/components/templates/TemplateDialog";
import DeleteTemplateDialog from "@/components/templates/DeleteTemplateDialog";
import { fetchTemplates, createTemplate, updateTemplate, deleteTemplate } from "@/services/templateService";
import { AgentTemplate } from "@/types/agent-template";
import type { TemplateFormValues } from "@/components/templates/TemplateDialog";

const AdminTemplatesPage = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<AgentTemplate | undefined>();
  
  // Query for fetching templates
  const { data: templates = [], isLoading, refetch } = useQuery({
    queryKey: ["templates"],
    queryFn: fetchTemplates
  });
  
  // Mutations for CRUD operations
  const createMutation = useMutation({
    mutationFn: (values: TemplateFormValues) => createTemplate({
      name: values.name,
      description: values.description,
      icon: values.icon,
      isActive: values.isActive
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      toast({
        title: "Success",
        description: "Template created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to create template: ${error.message}`,
        variant: "destructive",
      });
    }
  });
  
  const updateMutation = useMutation({
    mutationFn: ({ id, template }: { id: string, template: Partial<AgentTemplate> }) => 
      updateTemplate(id, template),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      toast({
        title: "Success",
        description: "Template updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to update template: ${error.message}`,
        variant: "destructive",
      });
    }
  });
  
  const deleteMutation = useMutation({
    mutationFn: deleteTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      toast({
        title: "Success",
        description: "Template deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to delete template: ${error.message}`,
        variant: "destructive",
      });
    }
  });
  
  const handleRefresh = () => {
    refetch();
    toast({
      title: "Refreshed",
      description: "Template list has been refreshed",
    });
  };

  const handleCreateTemplate = (values: TemplateFormValues) => {
    createMutation.mutate(values);
  };

  const handleEditTemplate = (template: AgentTemplate) => {
    setSelectedTemplate(template);
    setIsEditDialogOpen(true);
  };

  const handleUpdateTemplate = (values: TemplateFormValues) => {
    if (selectedTemplate) {
      updateMutation.mutate({
        id: selectedTemplate.id,
        template: values
      });
    }
  };

  const handleDeleteClick = (template: AgentTemplate) => {
    setSelectedTemplate(template);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (selectedTemplate) {
      deleteMutation.mutate(selectedTemplate.id);
    }
  };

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
                disabled={isLoading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button 
                size="sm" 
                onClick={() => setIsCreateDialogOpen(true)}
              >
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
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
                  </div>
                ) : (
                  <TemplateTable 
                    templates={templates} 
                    onEdit={handleEditTemplate}
                    onDelete={handleDeleteClick}
                  />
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
        
        <TemplateDialog
          open={isCreateDialogOpen}
          onOpenChange={setIsCreateDialogOpen}
          onSubmit={handleCreateTemplate}
          title="Create Template"
        />
        
        <TemplateDialog
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          onSubmit={handleUpdateTemplate}
          template={selectedTemplate}
          title="Edit Template"
        />
        
        <DeleteTemplateDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
          onConfirm={handleDeleteConfirm}
          template={selectedTemplate}
        />
      </AdminLayout>
    </MainLayout>
  );
};

export default AdminTemplatesPage;
