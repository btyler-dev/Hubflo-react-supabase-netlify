
import React, { useState, useEffect } from "react";
import MainLayout from "@/components/layout/MainLayout";
import AdminLayout from "@/components/settings/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Check, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { createGeneralLawFirmTemplateAgent } from "@/services/templateService";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useNavigate } from "react-router-dom";

const TemplateSetupPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const [isCreated, setIsCreated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const handleCreateGeneralLawFirmTemplate = async () => {
    try {
      setIsCreating(true);
      setError(null);
      
      const result = await createGeneralLawFirmTemplateAgent();
      
      if (result.error) {
        throw result.error;
      }
      
      setIsCreated(true);
      toast({
        title: "Template Created",
        description: "General Law Firm template has been created successfully.",
      });
    } catch (err: any) {
      console.error("Error creating template:", err);
      setError(err.message || "An unexpected error occurred");
      toast({
        variant: "destructive",
        title: "Failed to create template",
        description: err.message || "An unexpected error occurred",
      });
    } finally {
      setIsCreating(false);
    }
  };
  
  return (
    <MainLayout>
      <AdminLayout 
        title="Template Setup" 
        description="Create and manage template agents for the platform"
      >
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Create General Law Firm Template</CardTitle>
              <CardDescription>
                Set up the Lead Generation template for general law firms
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-500 mb-4">
                This will create a new template agent for general law firms with pre-configured fields and instructions.
              </p>
              
              {error && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              {isCreated && (
                <Alert className="mb-4 bg-green-50 border-green-200">
                  <Check className="h-4 w-4 text-green-600" />
                  <AlertTitle>Success</AlertTitle>
                  <AlertDescription>General Law Firm template created successfully!</AlertDescription>
                </Alert>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button 
                variant="outline" 
                onClick={() => navigate("/admin/templates")}
              >
                Back to Templates
              </Button>
              <Button 
                onClick={handleCreateGeneralLawFirmTemplate}
                disabled={isCreating || isCreated}
              >
                {isCreating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : isCreated ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Created
                  </>
                ) : (
                  "Create Template"
                )}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </AdminLayout>
    </MainLayout>
  );
};

export default TemplateSetupPage;
