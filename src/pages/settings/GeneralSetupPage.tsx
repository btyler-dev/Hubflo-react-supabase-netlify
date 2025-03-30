
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import MainLayout from "@/components/layout/MainLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useAutoSave } from "@/hooks/useAutoSave";
import SettingsLayout from "@/components/settings/SettingsLayout";
import { Building, Upload, BookOpen, Sparkles, Globe } from "lucide-react";
import WebsiteCrawler from "@/components/settings/WebsiteCrawler";

// Combined form schema for all settings
const generalSetupSchema = z.object({
  // Business settings
  name: z.string().min(2, { message: "Organization name must be at least 2 characters" }),
  description: z.string().optional(),
  business_overview: z.string().optional(),
  services_overview: z.string().optional(),
  contact_email: z.string().email("Invalid email").optional().or(z.literal("")),
  contact_phone: z.string().optional(),
  contact_website: z.string().url("Invalid URL").optional().or(z.literal("")),
  
  // AI Instructions settings
  general_instructions: z.string().optional(),
  general_restrictions: z.string().optional(),
  tone_of_voice: z.string().optional(),
  
  // Website settings
  hubflo_api_key: z.string().optional(),
  website_content: z.string().optional(),
});

type FormValues = z.infer<typeof generalSetupSchema>;

const GeneralSetupPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(generalSetupSchema),
    defaultValues: {
      name: organization?.name || "",
      description: organization?.description || "",
      business_overview: organization?.business_overview || "",
      services_overview: organization?.services_overview || "",
      contact_email: organization?.contact_info?.email || "",
      contact_phone: organization?.contact_info?.phone || "",
      contact_website: organization?.contact_info?.website || "",
      general_instructions: organization?.general_instructions || "",
      general_restrictions: organization?.general_restrictions || "",
      tone_of_voice: organization?.tone_of_voice || "",
      hubflo_api_key: organization?.hubflo_api_key || "",
      website_content: organization?.website_content || "",
    },
  });

  // Update form values when organization data changes
  useEffect(() => {
    if (organization) {
      form.reset({
        name: organization.name || "",
        description: organization.description || "",
        business_overview: organization.business_overview || "",
        services_overview: organization.services_overview || "",
        contact_email: organization.contact_info?.email || "",
        contact_phone: organization.contact_info?.phone || "",
        contact_website: organization.contact_info?.website || "",
        general_instructions: organization.general_instructions || "",
        general_restrictions: organization.general_restrictions || "",
        tone_of_voice: organization.tone_of_voice || "",
        hubflo_api_key: organization.hubflo_api_key || "",
        website_content: organization.website_content || "",
      });
    }
  }, [organization, form]);

  const onSubmit = async (data: FormValues) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      // Prepare contact info
      const contact_info = {
        email: data.contact_email || null,
        phone: data.contact_phone || null,
        website: data.contact_website || null,
      };

      // Update the organization
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          name: data.name,
          description: data.description || null,
          hubflo_api_key: data.hubflo_api_key || null,
          business_overview: data.business_overview || null,
          services_overview: data.services_overview || null,
          contact_info,
          general_instructions: data.general_instructions || null,
          general_restrictions: data.general_restrictions || null,
          tone_of_voice: data.tone_of_voice || null,
          website_content: data.website_content || null,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();

      toast({
        title: "Settings updated",
        description: "Your general settings have been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update settings",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleExtractedContent = (content: string) => {
    form.setValue("website_content", content);
    setDirty();
  };

  const handleGenerateWithAI = async () => {
    if (!organization?.id) return;
    
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-organization-profile', {
        body: { 
          organizationName: organization.name || '',
          websiteUrl: form.getValues('contact_website') || null,
          websiteContent: form.getValues('website_content') || null
        }
      });
      
      if (error) throw error;
      
      if (data) {
        // Update form with generated content
        form.setValue('business_overview', data.business_overview || form.getValues('business_overview'));
        form.setValue('services_overview', data.services_overview || form.getValues('services_overview'));
        form.setValue('description', data.description || form.getValues('description'));
        form.setValue('general_instructions', data.general_instructions || form.getValues('general_instructions'));
        form.setValue('general_restrictions', data.general_restrictions || form.getValues('general_restrictions'));
        form.setValue('tone_of_voice', data.tone_of_voice || form.getValues('tone_of_voice'));
        
        // Set form as dirty to trigger auto-save
        setDirty();
        
        toast({
          title: "AI Generation Complete",
          description: "Your organization profile has been generated using AI.",
        });
      } else {
        throw new Error("Failed to generate organization profile");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: error.message || "Failed to generate organization profile with AI.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      return form.handleSubmit(onSubmit)();
    },
    successMessage: "Settings saved automatically",
    errorMessage: "Failed to auto-save settings",
  });

  useEffect(() => {
    const subscription = form.watch(() => {
      setDirty();
    });
    return () => subscription.unsubscribe();
  }, [form, setDirty]);

  return (
    <MainLayout>
      <SettingsLayout 
        title="General Setup" 
        description="Configure your organization's general settings, business information, and AI behavior">
        <Form {...form}>
          <form className="space-y-6">
            <div className="space-y-6">
              {/* Organization Name - First */}
              <Card>
                <CardContent className="p-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-medium">Organization Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Acme Inc." {...field} disabled={isLoading} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
              
              {/* Website Integration - Second */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">Website Integration</h3>
                  
                  <FormField
                    control={form.control}
                    name="contact_website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website URL</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="https://example.com" 
                            {...field}
                            value={field.value || ''}
                            disabled={isLoading} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex flex-col sm:flex-row gap-3">
                    <WebsiteCrawler 
                      websiteUrl={form.watch("contact_website") || ""} 
                      onContentExtracted={handleExtractedContent} 
                    />
                    
                    <Button
                      type="button"
                      onClick={handleGenerateWithAI}
                      disabled={isGenerating || !form.watch("contact_website")}
                      className="w-full flex items-center gap-2"
                    >
                      {isGenerating ? (
                        <span className="flex items-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          Generating...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4" />
                          Generate Setup with AI
                        </span>
                      )}
                    </Button>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="website_content"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website Content</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Content extracted from your website" 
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
              
              {/* General Information */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">General Information</h3>
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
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
                </CardContent>
              </Card>
              
              {/* Business Information */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">Business Information</h3>
                  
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
              
              {/* Contact Information */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">Contact Information</h3>
                  
                  <FormField
                    control={form.control}
                    name="contact_email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Email</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="contact@example.com" 
                            type="email"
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
                    name="contact_phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Phone</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="+1 (555) 123-4567" 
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
              
              {/* AI Instructions */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">AI Behavior</h3>
                  
                  <FormField
                    control={form.control}
                    name="general_instructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>General Instructions</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter general instructions for all agents" 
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
                    name="general_restrictions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>General Restrictions</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter general restrictions for all agents" 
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
                    name="tone_of_voice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tone of Voice</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Professional, Friendly, Casual"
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
            </div>
            
            {isSaving && (
              <div className="flex justify-end">
                <span className="text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              </div>
            )}
          </form>
        </Form>
      </SettingsLayout>
    </MainLayout>
  );
};

export default GeneralSetupPage;
