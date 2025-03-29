
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Building } from "lucide-react";
import { LucideGlobe as Globe } from "@/components/ui/globals";
import { useToast } from "@/hooks/use-toast";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const businessSchema = z.object({
  name: z.string().min(2, { message: "Organization name must be at least 2 characters" }),
  description: z.string().optional(),
  hubflo_api_key: z.string().optional(),
  business_overview: z.string().optional(),
  services_overview: z.string().optional(),
});

type FormValues = z.infer<typeof businessSchema>;

const BusinessSettings = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: {
      name: organization?.name || "",
      description: organization?.description || "",
      hubflo_api_key: organization?.hubflo_api_key || "",
      business_overview: organization?.business_overview || "",
      services_overview: organization?.services_overview || "",
    },
  });

  // Update form values when organization data changes
  useEffect(() => {
    if (organization) {
      form.reset({
        name: organization.name || "",
        description: organization.description || "",
        hubflo_api_key: organization.hubflo_api_key || "",
        business_overview: organization.business_overview || "",
        services_overview: organization.services_overview || "",
      });
    }
  }, [organization, form]);

  const onSubmit = async (data: FormValues) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      // Update the organization
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          name: data.name,
          description: data.description || null,
          hubflo_api_key: data.hubflo_api_key || null,
          business_overview: data.business_overview || null,
          services_overview: data.services_overview || null,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();

      toast({
        title: "Business information updated",
        description: "Your organization information has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update business information",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6">Business Information</h1>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>General Information</CardTitle>
                <CardDescription>
                  Update your organization's basic details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Organization Name *</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder="Acme Inc." 
                            className="pl-10"
                            {...field} 
                            disabled={isLoading} 
                          />
                        </div>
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
                      <FormLabel>Short Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Brief description of your organization" 
                          {...field} 
                          value={field.value || ''}
                          disabled={isLoading} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="hubflo_api_key"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hubflo API Key</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="API key" 
                          {...field} 
                          value={field.value || ''}
                          disabled={isLoading} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Detailed Business Information</CardTitle>
                <CardDescription>
                  Provide information about your business for agents to reference
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="business_overview"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Overview</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="General information about your company" 
                          className="min-h-32"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="services_overview"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Services Overview</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Description of products or services your company offers" 
                          className="min-h-32"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
            
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <span className="flex items-center gap-1">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Saving...
                </span>
              ) : (
                <span>Save Changes</span>
              )}
            </Button>
          </form>
        </Form>
      </div>
    </MainLayout>
  );
};

export default BusinessSettings;
