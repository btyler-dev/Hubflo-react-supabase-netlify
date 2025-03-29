
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Upload, Image } from "lucide-react";

// Appearance settings schema
const appearanceSchema = z.object({
  brand_color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: "Please enter a valid hex color code (e.g., #3B82F6)",
  }).default("#3B82F6").optional(),
});

type FormValues = z.infer<typeof appearanceSchema>;

const AppearanceSettings = () => {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(appearanceSchema),
    defaultValues: {
      brand_color: organization?.brand_color || "#3B82F6",
    },
  });

  // Update form values when organization data changes
  useEffect(() => {
    if (organization) {
      form.reset({
        brand_color: organization.brand_color || "#3B82F6",
      });
    }
  }, [organization, form]);

  const onSubmit = async (data: FormValues) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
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
          brand_color: data.brand_color || null,
          logo_url: logoUrl,
          banner_url: bannerUrl,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();

      toast({
        title: "Appearance updated",
        description: "Your appearance settings have been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update appearance",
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
    successMessage: "Appearance saved automatically",
    errorMessage: "Failed to auto-save appearance settings",
  });

  useEffect(() => {
    const subscription = form.watch(() => {
      setDirty();
    });
    return () => subscription.unsubscribe();
  }, [form, setDirty]);

  return (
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
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 space-y-4">
            <h3 className="text-lg font-medium">Logo & Branding</h3>
            
            <FormItem>
              <FormLabel>Organization Logo</FormLabel>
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
                    <div className="h-12 w-12 text-muted-foreground flex items-center justify-center">
                      <span>Logo</span>
                    </div>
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
          </CardContent>
        </Card>
        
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
            <span>Save Appearance Settings</span>
          )}
        </Button>
      </form>
    </Form>
  );
};

export default AppearanceSettings;
