import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Upload, Image } from "lucide-react";
import BrandColorSelector from "@/components/settings/BrandColorSelector";
import ChatBackgroundSelector from "@/components/settings/ChatBackgroundSelector";
import { updateOrganizationChatBackground } from "@/services/organization";
import { Switch } from "@/components/ui/switch";
import ChatInterfacePreview from "@/components/previews/ChatInterfacePreview";

// Appearance settings schema
const appearanceSchema = z.object({
  brand_color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: "Please enter a valid hex color code (e.g., #3B82F6)",
  }).default("#3B82F6").optional(),
  display_hubflo_branding: z.boolean().default(true),
});

type FormValues = z.infer<typeof appearanceSchema>;

const AppearanceSettings = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState<'logo' | 'banner' | null>(null);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(appearanceSchema),
    defaultValues: {
      brand_color: organization?.brand_color || "#3B82F6",
      display_hubflo_branding: organization?.display_hubflo_branding !== false, // default to true if undefined
    },
  });

  // Update form values when organization data changes
  useEffect(() => {
    if (organization) {
      form.reset({
        brand_color: organization.brand_color || "#3B82F6",
        display_hubflo_branding: organization.display_hubflo_branding !== false, // default to true if undefined
      });
    }
  }, [organization, form]);

  const onSubmit = async (data: FormValues) => {
    if (!organization?.id) return false;
    
    setIsLoading(true);
    try {
      // Only update the brand color, not the logo/banner files here
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          brand_color: data.brand_color || null,
          display_hubflo_branding: data.display_hubflo_branding,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();
      
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update appearance",
        description: error.message || "An unexpected error occurred.",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Handle file uploads for logo and banner
  const handleFileUpload = async (fileType: 'logo' | 'banner', file: File) => {
    if (!organization?.id) {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: "Organization ID not found. Please refresh the page and try again.",
      });
      return;
    }
    
    setIsUploading(fileType);
    
    try {
      // Validate the file
      const maxSize = fileType === 'logo' ? 2 : 5; // 2MB for logo, 5MB for banner
      
      if (!file.type.startsWith('image/')) {
        throw new Error('Please upload an image file (JPG, PNG, etc.)');
      }
      
      if (file.size > maxSize * 1024 * 1024) {
        throw new Error(`File size exceeds ${maxSize}MB limit.`);
      }
      
      // Upload the file to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${organization.id}-${fileType}-${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('organization_logos')
        .upload(fileName, file, {
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        throw new Error(`Error uploading image: ${uploadError.message}`);
      }

      // Get the public URL
      const { data: publicUrlData } = supabase.storage
        .from('organization_logos')
        .getPublicUrl(fileName);

      if (!publicUrlData || !publicUrlData.publicUrl) {
        throw new Error("Failed to get public URL for uploaded file");
      }

      const fileUrl = publicUrlData.publicUrl;
      
      // Update the organization with the new URL
      const updateData = fileType === 'logo' 
        ? { logo_url: fileUrl } 
        : { banner_url: fileUrl };
        
      const { error: updateError } = await supabase
        .from("organizations")
        .update(updateData)
        .eq("id", organization.id);

      if (updateError) {
        console.error("Organization update error:", updateError);
        throw new Error(`Error updating organization: ${updateError.message}`);
      }
      
      // Refresh the profile to get the updated organization data
      await refreshProfile();
      
      toast({
        title: `${fileType.charAt(0).toUpperCase() + fileType.slice(1)} updated`,
        description: `Your ${fileType} has been uploaded successfully.`,
      });
    } catch (error: any) {
      console.error(`${fileType} upload error:`, error);
      toast({
        variant: "destructive",
        title: `Failed to upload ${fileType}`,
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsUploading(null);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      handleFileUpload('logo', file);
    }
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      handleFileUpload('banner', file);
    }
  };

  const handleChatBackgroundChange = async (background: string) => {
    if (!organization?.id) return;
    try {
      await updateOrganizationChatBackground(organization.id, background);
      await refreshProfile();
      toast({
        title: "Background updated",
        description: "Chat background has been updated successfully.",
      });
    } catch (error: any) {
      console.error("Error updating chat background:", error);
      toast({
        variant: "destructive",
        title: "Failed to update background",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  // Use auto-save only for the form fields, not for file uploads
  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      return form.handleSubmit(onSubmit)();
    },
    successMessage: "Appearance saved automatically",
    errorMessage: "Failed to auto-save appearance settings",
  });

  // State for live preview updates
  const [previewSettings, setPreviewSettings] = useState({
    brandColor: organization?.brand_color || "#3B82F6",
    logoUrl: organization?.logo_url || "",
    showHubfloBranding: (organization as any)?.display_hubflo_branding !== false
  });

  /* ---------- watch for live preview updates ---------- */
  const watchedValues = useWatch({
    control: form.control,
    defaultValue: {
      brand_color: organization?.brand_color || "#3B82F6",
      display_hubflo_branding: (organization as any)?.display_hubflo_branding !== false,
    }
  });

  // Update preview settings whenever watched values change
  useEffect(() => {
    setPreviewSettings({
      brandColor: watchedValues.brand_color || "#3B82F6",
      logoUrl: organization?.logo_url || "",
      showHubfloBranding: watchedValues.display_hubflo_branding !== false
    });
  }, [watchedValues, organization?.logo_url]);

  // Watch for form changes to trigger auto-save
  useEffect(() => {
    const subscription = form.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [form, setDirty]);



  // Update preview when organization data changes (logo uploads)
  useEffect(() => {
    if (organization) {
      setPreviewSettings(prev => ({
        ...prev,
        logoUrl: organization.logo_url || "",
        showHubfloBranding: (organization as any)?.display_hubflo_branding !== false
      }));
    }
  }, [organization]);

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Configuration */}
        <div className="lg:col-span-2">
          <Form {...form}>
            <form className="space-y-6">
        <Card>
          <CardContent className="p-6 space-y-4">
            <h3 className="text-lg font-medium">Brand Appearance</h3>
            
            <FormField
              control={form.control}
              name="brand_color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Brand Color</FormLabel>
                  <FormControl>
                    <BrandColorSelector 
                      value={field.value || '#3B82F6'} 
                      onChange={field.onChange}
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
            <h3 className="text-lg font-medium">Logo & Branding</h3>
            
            <FormField
              control={form.control}
              name="display_hubflo_branding"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel>Display Hubflo Branding</FormLabel>
                    <FormDescription>
                      Show "Powered by Hubflo" in the chat and splash screens
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            
            <FormItem>
              <FormLabel>Organization Logo</FormLabel>
              <div className="flex items-center gap-4">
                <div className="h-24 w-24 rounded-md border border-input flex items-center justify-center bg-muted">
                  {organization?.logo_url ? (
                    <img 
                      src={organization.logo_url} 
                      alt="Organization logo" 
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <div className="h-12 w-12 text-muted-foreground flex items-center justify-center">
                      <span>Logo</span>
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full max-w-[200px]"
                    disabled={isUploading !== null}
                    onClick={() => document.getElementById('logo-upload')?.click()}
                  >
                    {isUploading === 'logo' ? (
                      <>
                        <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Logo
                      </>
                    )}
                  </Button>
                  <Input
                    id="logo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoChange}
                    disabled={isUploading !== null}
                    // Clear the input value after selection to allow reselecting the same file
                    onClick={(e) => (e.target as HTMLInputElement).value = ''}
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
                  {organization?.banner_url ? (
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
                    className="w-full max-w-[200px]"
                    disabled={isUploading !== null}
                    onClick={() => document.getElementById('banner-upload')?.click()}
                  >
                    {isUploading === 'banner' ? (
                      <>
                        <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Banner
                      </>
                    )}
                  </Button>
                  <Input
                    id="banner-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleBannerChange}
                    disabled={isUploading !== null}
                    // Clear the input value after selection to allow reselecting the same file
                    onClick={(e) => (e.target as HTMLInputElement).value = ''}
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    Recommended: Wide image (1200×300px), max 5MB. PNG or JPG.
                  </p>
                </div>
              </div>
            </FormItem>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 space-y-4">
            <h3 className="text-lg font-medium">Chat Background</h3>
            {organization && (
              <ChatBackgroundSelector
                organizationId={organization.id}
                currentBackground={organization.chat_background || 'default'}
                onBackgroundChange={handleChatBackgroundChange}
              />
            )}
          </CardContent>
        </Card>
        
              {(isSaving || isUploading) && (
                <div className="flex justify-end">
                  <span className="text-sm text-muted-foreground">
                    {isSaving ? "Auto-saving..." : 
                     isUploading ? `Uploading ${isUploading}...` : ""}
                  </span>
                </div>
              )}
            </form>
          </Form>
        </div>

        {/* Right Column - Preview */}
        <div className="lg:col-span-1">
          <div className="sticky top-6">
            {/* Debug: Temporary visible block to test layout */}
            <div className="mb-4 p-4 bg-blue-100 border border-blue-300 rounded-lg">
              <h3 className="text-sm font-medium text-blue-800">Preview Debug</h3>
              <p className="text-xs text-blue-600">Brand Color: {previewSettings.brandColor}</p>
              <p className="text-xs text-blue-600">Logo: {previewSettings.logoUrl || "None"}</p>
              <p className="text-xs text-blue-600">Branding: {previewSettings.showHubfloBranding ? "On" : "Off"}</p>
            </div>
            
            <ChatInterfacePreview
              brandColor={previewSettings.brandColor}
              logoUrl={previewSettings.logoUrl}
              agentName={organization?.name || "AI Assistant"}
              organizationName={organization?.name || "Your Organization"}
              showHubfloBranding={previewSettings.showHubfloBranding}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppearanceSettings;
