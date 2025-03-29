import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Building, Upload, Image } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";
import ImageLibraryPicker from "@/components/common/ImageLibraryPicker";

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

  useEffect(() => {
    if (organization) {
      form.reset({
        brand_color: organization.brand_color || "#3B82F6",
      });
    }
  }, [organization, form]);

  const saveChanges = async (data: FormValues, files?: { logo?: File, banner?: File }, newBannerUrl?: string): Promise<boolean> => {
    if (!organization?.id) return false;
    
    try {
      let logoUrl = organization?.logo_url;
      if (files?.logo) {
        const fileExt = files.logo.name.split('.').pop();
        const fileName = `${organization.id}-logo.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('organization_logos')
          .upload(fileName, files.logo, {
            upsert: true,
          });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('organization_logos')
          .getPublicUrl(fileName);

        logoUrl = publicUrlData.publicUrl;
      }

      let bannerUrl = organization?.banner_url;
      if (files?.banner) {
        const fileExt = files.banner.name.split('.').pop();
        const fileName = `${organization.id}-banner.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('organization_logos')
          .upload(fileName, files.banner, {
            upsert: true,
          });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('organization_logos')
          .getPublicUrl(fileName);

        bannerUrl = publicUrlData.publicUrl;
      }

      if (newBannerUrl) {
        bannerUrl = newBannerUrl;
      }

      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          brand_color: data.brand_color || null,
          logo_url: logoUrl,
          banner_url: bannerUrl,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      await refreshProfile();
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update appearance",
        description: error.message || "An unexpected error occurred.",
      });
      return false;
    }
  };

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const values = form.getValues();
      const files = {
        logo: logoFile || undefined,
        banner: bannerFile || undefined
      };
      setLogoFile(null);
      setBannerFile(null);
      return await saveChanges(values, files);
    },
    successMessage: "Appearance settings saved automatically",
    errorMessage: "Failed to auto-save appearance settings",
  });

  useEffect(() => {
    const subscription = form.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [form, setDirty]);

  useEffect(() => {
    if (logoFile || bannerFile) {
      setDirty();
    }
  }, [logoFile, bannerFile, setDirty]);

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

  return (
    <div>
      <Form {...form}>
        <form className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-6">
                <FormItem>
                  <FormLabel className="text-base font-medium text-gray-700">Logo</FormLabel>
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
                    <div className="flex-1 space-y-2">
                      <div
                        className="w-full relative overflow-hidden cursor-pointer h-10 inline-flex items-center justify-center whitespace-nowrap rounded-md bg-muted text-sm font-medium text-muted-foreground ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input hover:bg-accent hover:text-accent-foreground"
                        onClick={() => document.getElementById('logo-upload')?.click()}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Logo
                        <Input
                          id="logo-upload"
                          type="file"
                          accept="image/*"
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          onChange={handleLogoChange}
                          disabled={isLoading || isSaving}
                        />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Recommended: Square image, max 2MB. PNG or JPG.
                      </p>
                    </div>
                  </div>
                </FormItem>

                <FormItem>
                  <FormLabel className="text-base font-medium text-gray-700">Chat Banner</FormLabel>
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
                    <div className="flex gap-2">
                      <div
                        className="flex-1 relative overflow-hidden cursor-pointer h-10 inline-flex items-center justify-center whitespace-nowrap rounded-md bg-muted text-sm font-medium text-muted-foreground ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input hover:bg-accent hover:text-accent-foreground"
                        onClick={() => document.getElementById('banner-upload')?.click()}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Banner
                        <Input
                          id="banner-upload"
                          type="file"
                          accept="image/*"
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          onChange={handleBannerChange}
                          disabled={isLoading || isSaving}
                        />
                      </div>
                      <ImageLibraryPicker
                        onSelectImage={(url) => {
                          saveChanges({ brand_color: form.getValues("brand_color") }, { banner: null }, url);
                        }}
                        imageType="banner"
                        selectedImage={organization?.banner_url}
                        className="flex-1"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Recommended: Wide image (1200×300px), max 5MB. PNG or JPG.
                    </p>
                  </div>
                </FormItem>
                
                <FormField
                  control={form.control}
                  name="brand_color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium text-gray-700">Brand Color</FormLabel>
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
                            disabled={isLoading || isSaving} 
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

export default AppearanceSettings;
