
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import MainLayout from "@/components/layout/MainLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import AgentForm from "@/components/agent/AgentForm";
import AgentFormFieldsTab from "@/components/agent/tabs/AgentFormFieldsTab";
import { fetchTemplateAgentById } from "@/services/templateService";

const AgentTemplateEdit = () => {
  const [template, setTemplate] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const fetchTemplate = async () => {
      if (!id) return;

      try {
        // Fetch the template agent
        const { data, error } = await fetchTemplateAgentById(id);

        if (error) throw error;
        
        if (!data) {
          toast({
            variant: "destructive",
            title: "Template not found",
            description: "The template you're trying to edit doesn't exist.",
          });
          navigate("/settings/admin/templates");
          return;
        }

        // Check if this is actually a template
        if (!data.is_template) {
          toast({
            variant: "destructive",
            title: "Not a template",
            description: "This agent is not a template.",
          });
          navigate("/settings/admin/templates");
          return;
        }

        setTemplate(data);
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Failed to load template",
          description: error.message || "An unexpected error occurred.",
        });
        navigate("/settings/admin/templates");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTemplate();
  }, [id, navigate, toast]);

  const handleBack = () => {
    navigate("/settings/admin/templates");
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
      <div className="container py-6 max-w-4xl mx-auto">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={handleBack} className="mr-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Templates
          </Button>
          <h1 className="text-2xl font-bold">Edit Template: {template?.title}</h1>
        </div>

        <Tabs defaultValue="details" className="space-y-6">
          <TabsList>
            <TabsTrigger value="details">Template Details</TabsTrigger>
            <TabsTrigger value="form-fields">Form Fields</TabsTrigger>
          </TabsList>

          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle>Template Information</CardTitle>
              </CardHeader>
              <CardContent>
                <AgentForm agent={template} isEditMode={true} isTemplate={true} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="form-fields">
            <AgentFormFieldsTab agent={template} />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default AgentTemplateEdit;
