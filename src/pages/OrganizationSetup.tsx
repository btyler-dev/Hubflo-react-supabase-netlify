
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Upload, Building } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  name: z.string().min(2, { message: "Organization name must be at least 2 characters" }),
  description: z.string().optional(),
  hubflo_api_key: z.string().optional(),
  brand_color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: "Please enter a valid hex color code (e.g., #3B82F6)",
  }).default("#3B82F6"),
});

type FormValues = z.infer<typeof formSchema>;

const OrganizationSetup = () => {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      hubflo_api_key: "",
      brand_color: "#3B82F6",
    },
  });

  const onSubmit = async (data: FormValues) => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      // Create the organization
      const { data: org, error: orgError } = await supabase
        .from("organizations")
        .insert([{
          name: data.name,
          description: data.description || null,
          hubflo_api_key: data.hubflo_api_key || null,
          brand_color: data.brand_color,
        }])
        .select("id")
        .single();

      if (orgError) throw orgError;

      // Upload the logo if provided
      let logoUrl = null;
      if (logoFile && org.id) {
        const fileExt = logoFile.name.split('.').pop();
        const fileName = `${org.id}.${fileExt}`;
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

        // Update the organization with the logo URL
        const { error: updateError } = await supabase
          .from("organizations")
          .update({ logo_url: logoUrl })
          .eq("id", org.id);

        if (updateError) throw updateError;
      }

      // Update the user's profile with the organization ID
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ organization_id: org.id })
        .eq("id", user.id);

      if (profileError) throw profileError;

      // Refresh the profile to get the updated data
      await refreshProfile();

      toast({
        title: "Organization created!",
        description: "Your organization has been set up successfully.",
      });
      
      // Redirect to dashboard
      navigate("/dashboard");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to create organization",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  return (
    <div className="min-h-screen bg-background p-6 flex items-center justify-center">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Set up your organization</CardTitle>
          <CardDescription>
            Create your organization to get started with the application.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                      onChange={handleFileChange}
                      disabled={isLoading}
                    />
                    <p className="mt-2 text-xs text-muted-foreground">
                      Recommended: Square image, max 2MB. PNG or JPG.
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
                        style={{ backgroundColor: field.value }}
                      />
                      <FormControl>
                        <Input type="text" placeholder="#3B82F6" {...field} disabled={isLoading} />
                      </FormControl>
                    </div>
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
              
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <span className="flex items-center gap-1">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Creating...
                  </span>
                ) : (
                  <span>Create Organization</span>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};

export default OrganizationSetup;
