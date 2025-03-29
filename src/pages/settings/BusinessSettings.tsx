
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Building } from "lucide-react";
import { LucideGlobe as Globe } from "@/components/ui/globals";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";

const businessSchema = z.object({
  name: z.string().min(2, { message: "Organization name must be at least 2 characters" }),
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
        hubflo_api_key: organization.hubflo_api_key || "",
        business_overview: organization.business_overview || "",
        services_overview: organization.services_overview || "",
      });
    }
  }, [organization, form]);

  const saveChanges = async (data: FormValues): Promise<boolean> => {
    if (!organization?.id) return false;
    
    try {
      // Update the organization
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          name: data.name,
          hubflo_api_key: data.hubflo_api_key || null,
          business_overview: data.business_overview || null,
          services_overview: data.services_overview || null,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update business information",
        description: error.message || "An unexpected error occurred.",
      });
      return false;
    }
  };

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const values = form.getValues();
      return await saveChanges(values);
    },
    successMessage: "Business information saved automatically",
    errorMessage: "Failed to auto-save business information",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    const subscription = form.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [form, setDirty]);

  return (
    <div>
      <Form {...form}>
        <form className="space-y-6">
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
                          disabled={isLoading || isSaving} 
                        />
                      </div>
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
                        disabled={isLoading || isSaving} 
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
                        disabled={isLoading || isSaving} 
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
                        disabled={isLoading || isSaving} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
          
          {isSaving && (
            <div className="flex justify-end">
              <span className="text-sm text-muted-foreground">
                Auto-saving...
              </span>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
};

export default BusinessSettings;
