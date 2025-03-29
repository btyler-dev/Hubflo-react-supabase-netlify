
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import MainLayout from "@/components/layout/MainLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useAutoSave } from "@/hooks/useAutoSave";
import SettingsLayout from "@/components/settings/SettingsLayout";
import { Building, Globe, BookOpen, Upload, Image } from "lucide-react";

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
  brand_color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: "Please enter a valid hex color code (e.g., #3B82F6)",
  }).default("#3B82F6").optional(),
  
  // AI Instructions settings
  general_instructions: z.string().optional(),
  general_restrictions: z.string().optional(),
  tone_of_voice: z.string().optional(),
  
  // Website settings
  hubflo_api_key: z.string().optional(),
});

type FormValues = z.infer<typeof generalSetupSchema>;

const GeneralSetupPage = () => {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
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
      brand_color: organization?.brand_color || "#3B82F6",
      general_instructions: organization?.general_instructions || "",
      general_restrictions: organization?.general_restrictions || "",
      tone_of_voice: organization?.tone_of_voice || "",
      hubflo_api_key: organization?.hubflo_api_key || "",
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
        brand_color: organization.brand_color || "#3B82F6",
        general_instructions: organization.general_instructions || "",
        general_restrictions: organization.general_restrictions || "",
        tone_of_voice: organization.tone_of_voice || "",
        hubflo_api_key: organization.hubflo_api_key || "",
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

      // Upload the logo if provided
      let logoUrl = organization?.logo_url;
      if (logoFile) {
        const fileExt = logoFile.name.split('.').pop();
        const fileName = `${organization.id}-logo.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('organization_logos')
          .upload(fileName, logoFile, {
            upsert: true,
          });

        if (uploadError) throw uploadError;

        // Get the public URL
        const { data: publicUrlData } = supabase.storage
          .from('organization_logos')
          .getPublicUrl(fileName);

        logoUrl = publicUrlData.publicUrl;
      }

      // Upload the banner if provided
      let bannerUrl = organization?.banner_url;
      if (bannerFile) {
        const fileExt = bannerFile.name.split('.').pop();
        const fileName = `${organization.id}-banner.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('organization_logos')
          .upload(fileName, bannerFile, {
            upsert: true,
          });

        if (uploadError) throw uploadError;

        // Get the public URL
        const { data: publicUrlData } = supabase.storage
          .from('organization_logos')
          .getPublicUrl(fileName);

        bannerUrl = publicUrlData.publicUrl;
      }

      // Update the organization
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          name: data.name,
          description: data.description || null,
          hubflo_api_key: data.hubflo_api_key || null,
          brand_color: data.brand_color || null,
          logo_url: logoUrl,
          banner_url: bannerUrl,
          business_overview: data.business_overview || null,
          services_overview: data.services_overview || null,
          contact_info,
          general_instructions: data.general_instructions || null,
          general_restrictions: data.general_restrictions || null,
          tone_of_voice: data.tone_of_voice || null,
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

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 1024 * 1024 * 2) { // 2MB max
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Logo image must be less than 2MB.",
        });
        return;
      }
      setLogoFile(file);
    }
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 1024 * 1024 * 5) { // 5MB max
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Banner image must be less than 5MB.",
        });
        return;
      }
      setBannerFile(file);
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
            <Tabs defaultValue="business">
              <TabsList className="mb-6 w-full justify-start">
                <TabsTrigger value="business" className="flex items-center gap-2">
                  <Building className="h-4 w-4" />
                  <span>Business</span>
                </TabsTrigger>
                <TabsTrigger value="website" className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  <span>Website</span>
                </TabsTrigger>
                <TabsTrigger value="ai" className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  <span>AI Instructions</span>
                </TabsTrigger>
              </TabsList>
              
              {/* Business Settings Tab */}
              <TabsContent value="business">
                <div className="space-y-6">
                  <Card>
                    <CardContent className="p-6 space-y-4">
                      <h3 className="text-lg font-medium">General Information</h3>
                      
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Organization Name *</FormLabel>
                            <FormControl>
                              <Input placeholder="Acme Inc." {...field} disabled={isLoading} />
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
                  
                  <Card>
                    <CardContent className="p-6 space-y-4">
                      <h3 className="text-lg font-medium">Appearance</h3>
                      
                      <div className="space-y-4">
                        <FormItem>
                          <FormLabel>Logo</FormLabel>
                          <div className="flex items-center gap-4">
                            <div className="h-24 w-24 rounded-md border border-input flex items-center justify-center bg-muted">
                              {logoFile ? (
                                <img 
                                  src={URL.createObjectURL(logoFile)} 
                                  alt="Logo preview" 
                                  className="max-h-full max-w-full object-contain"
                                />
                              ) : organization?.logo_url ? (
                                <img 
                                  src={organization.logo_url} 
                                  alt="Organization logo" 
                                  className="max-h-full max-w-full object-contain"
                                />
                              ) : (
                                <Building className="h-12 w-12 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex-1">
                              <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                disabled={isLoading}
                                onClick={() => document.getElementById('logo-upload')?.click()}
                              >
                                <Upload className="mr-2 h-4 w-4" />
                                Upload Logo
                              </Button>
                              <Input
                                id="logo-upload"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleLogoChange}
                                disabled={isLoading}
                              />
                              <p className="mt-2 text-xs text-muted-foreground">
                                Recommended: Square image, max 2MB. PNG or JPG.
                              </p>
                            </div>
                          </div>
                        </FormItem>

                        <FormItem>
                          <FormLabel>Chat Banner</FormLabel>
                          <div className="flex flex-col gap-4">
                            <div className="h-32 w-full rounded-md border border-input flex items-center justify-center bg-muted overflow-hidden">
                              {bannerFile ? (
                                <img 
                                  src={URL.createObjectURL(bannerFile)} 
                                  alt="Banner preview" 
                                  className="w-full h-full object-cover"
                                />
                              ) : organization?.banner_url ? (
                                <img 
                                  src={organization.banner_url} 
                                  alt="Organization banner" 
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Image className="h-12 w-12 text-muted-foreground" />
                              )}
                            </div>
                            <div>
                              <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                disabled={isLoading}
                                onClick={() => document.getElementById('banner-upload')?.click()}
                              >
                                <Upload className="mr-2 h-4 w-4" />
                                Upload Banner
                              </Button>
                              <Input
                                id="banner-upload"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleBannerChange}
                                disabled={isLoading}
                              />
                              <p className="mt-2 text-xs text-muted-foreground">
                                Recommended: Wide image (1200×300px), max 5MB. PNG or JPG.
                              </p>
                            </div>
                          </div>
                        </FormItem>
                        
                        <FormField
                          control={form.control}
                          name="brand_color"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Brand Color</FormLabel>
                              <div className="flex items-center gap-4">
                                <div 
                                  className="h-10 w-10 rounded-md border"
                                  style={{ backgroundColor: field.value || "#3B82F6" }}
                                />
                                <FormControl>
                                  <Input 
                                    type="text" 
                                    placeholder="#3B82F6" 
                                    {...field} 
                                    value={field.value || ''} 
                                    disabled={isLoading} 
                                  />
                                </FormControl>
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>
                  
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
                      
                      <FormField
                        control={form.control}
                        name="contact_website"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Website</FormLabel>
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
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              
              {/* Website Settings Tab */}
              <TabsContent value="website">
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <h3 className="text-lg font-medium">Website Integration</h3>
                    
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
              </TabsContent>
              
              {/* AI Instructions Tab */}
              <TabsContent value="ai">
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
              </TabsContent>
            </Tabs>
            
            {isSaving && (
              <div className="flex justify-end">
                <span className="text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              </div>
            )}
            
            <Button type="submit" className="w-full" disabled={isLoading || isSaving}>
              {isLoading ? (
                <span className="flex items-center gap-1">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Saving...
                </span>
              ) : (
                <span>Save All Settings</span>
              )}
            </Button>
          </form>
        </Form>
      </SettingsLayout>
    </MainLayout>
  );
};

export default GeneralSetupPage;
