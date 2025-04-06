import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Upload, Building, Image } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const formSchema = z.object({
  name: z.string().min(2, { message: "Organization name must be at least 2 characters" }),
  description: z.string().optional(),
  hubflo_api_key: z.string().optional(),
  brand_color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: "Please enter a valid hex color code (e.g., #3B82F6)",
  }).default("#3B82F6").optional(),
  business_overview: z.string().optional(),
  services_overview: z.string().optional(),
  legal_disclaimer: z.string().optional(),
  contact_email: z.string().email("Invalid email").optional().or(z.literal("")),
  contact_phone: z.string().optional(),
  contact_website: z.string().url("Invalid URL").optional().or(z.literal("")),
  tone_of_voice: z.string().optional(),
  response_length: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const toneOptions = [
  { value: "Professional", label: "Professional", description: "Use formal language, avoid casual expressions, maintain a business-appropriate tone at all times. Be respectful, precise, and thorough while avoiding humor or personal anecdotes." },
  { value: "Friendly", label: "Friendly", description: "Adopt a warm, approachable tone that balances professionalism with conversational friendliness. Use occasional light humor where appropriate and show empathy in responses. Aim to sound like a helpful colleague." },
  { value: "Casual", label: "Casual", description: "Use relaxed, everyday language that feels conversational and informal. Feel free to use common expressions, contractions, and a more personal tone. Be friendly and relatable while remaining respectful." },
  { value: "Technical", label: "Technical", description: "Employ precise terminology and detailed explanations. Prioritize accuracy and thoroughness over simplicity. Use industry-standard terms and concepts, and provide context for technical information." },
  { value: "Empathetic", label: "Empathetic", description: "Focus on understanding and acknowledging user feelings. Use supportive language, validate concerns, and demonstrate active listening. Show compassion and patience in all interactions." },
];

const responseOptions = [
  { value: "Balanced", label: "Balanced", description: "Provide comprehensive answers that cover all necessary details while remaining concise. Aim for 2-3 paragraphs for complex questions, with bulleted lists where appropriate. Strike a balance between thoroughness and brevity." },
  { value: "Concise", label: "Concise", description: "Keep responses brief and to the point. Use short paragraphs, focus only on the most essential information, and minimize examples unless specifically requested. Ideal for busy users who need quick answers." },
  { value: "Detailed", label: "Detailed", description: "Provide thorough, comprehensive responses that explore all aspects of a question. Include examples, context, and additional relevant information. Use multiple paragraphs, lists, and structured information where helpful." },
  { value: "Minimal", label: "Minimal", description: "Provide the shortest possible answers that still address the question. Use single sentences or very short paragraphs. Focus exclusively on answering exactly what was asked with no additional information." },
  { value: "Comprehensive", label: "Comprehensive", description: "Deliver exhaustive responses that cover every angle of a topic. Include detailed explanations, multiple examples, potential alternatives, and related considerations. Prioritize completeness over brevity." },
];

const OrganizationSettings = () => {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: organization?.name || "",
      description: organization?.description || "",
      hubflo_api_key: organization?.hubflo_api_key || "",
      brand_color: organization?.brand_color || "#3B82F6",
      business_overview: organization?.business_overview || "",
      services_overview: organization?.services_overview || "",
      legal_disclaimer: organization?.legal_disclaimer || "",
      contact_email: organization?.contact_info?.email || "",
      contact_phone: organization?.contact_info?.phone || "",
      contact_website: organization?.contact_info?.website || "",
      tone_of_voice: organization?.tone_of_voice || "Professional",
      response_length: organization?.response_length || "Balanced",
    },
  });

  useEffect(() => {
    if (organization) {
      form.reset({
        name: organization.name || "",
        description: organization.description || "",
        hubflo_api_key: organization.hubflo_api_key || "",
        brand_color: organization.brand_color || "#3B82F6",
        business_overview: organization.business_overview || "",
        services_overview: organization.services_overview || "",
        legal_disclaimer: organization.legal_disclaimer || "",
        contact_email: organization.contact_info?.email || "",
        contact_phone: organization.contact_info?.phone || "",
        contact_website: organization.contact_info?.website || "",
        tone_of_voice: organization.tone_of_voice || "Professional",
        response_length: organization.response_length || "Balanced",
      });
    }
  }, [organization, form]);

  const onSubmit = async (data: FormValues) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      const contact_info = {
        email: data.contact_email || null,
        phone: data.contact_phone || null,
        website: data.contact_website || null,
      };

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

        const { data: publicUrlData } = supabase.storage
          .from('organization_logos')
          .getPublicUrl(fileName);

        logoUrl = publicUrlData.publicUrl;
      }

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

        const { data: publicUrlData } = supabase.storage
          .from('organization_logos')
          .getPublicUrl(fileName);

        bannerUrl = publicUrlData.publicUrl;
      }

      const selectedTone = toneOptions.find(option => option.value === data.tone_of_voice);
      const tone_of_voice_description = selectedTone?.description || null;
      
      const selectedLength = responseOptions.find(option => option.value === data.response_length);
      const response_length_description = selectedLength?.description || null;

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
          legal_disclaimer: data.legal_disclaimer || null,
          contact_info,
          tone_of_voice: data.tone_of_voice || "Professional",
          tone_of_voice_description,
          response_length: data.response_length || "Balanced",
          response_length_description
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      await refreshProfile();

      toast({
        title: "Settings updated",
        description: "Your organization settings have been updated successfully.",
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
      if (file.size > 1024 * 1024 * 2) {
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
      if (file.size > 1024 * 1024 * 5) {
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
    <MainLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6">Organization Settings</h1>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs defaultValue="basic">
              <TabsList className="mb-6">
                <TabsTrigger value="basic">Basic Information</TabsTrigger>
                <TabsTrigger value="appearance">Appearance</TabsTrigger>
                <TabsTrigger value="ai-settings">AI Settings</TabsTrigger>
                <TabsTrigger value="business">Business Information</TabsTrigger>
                <TabsTrigger value="contact">Contact Information</TabsTrigger>
              </TabsList>
              
              <TabsContent value="basic">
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

              <TabsContent value="appearance">
                <Card>
                  <CardHeader>
                    <CardTitle>Appearance</CardTitle>
                    <CardDescription>
                      Customize your organization's visual identity
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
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
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="ai-settings">
                <Card>
                  <CardHeader>
                    <CardTitle>AI Behavior Settings</CardTitle>
                    <CardDescription>
                      Control how your AI agents respond to users
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="tone_of_voice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tone of Voice</FormLabel>
                          <Select 
                            onValueChange={field.onChange} 
                            defaultValue={field.value}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select tone of voice" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {toneOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-sm text-muted-foreground mt-2">
                            {toneOptions.find(option => option.value === field.value)?.description}
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="response_length"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Response Length</FormLabel>
                          <Select 
                            onValueChange={field.onChange} 
                            defaultValue={field.value}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select response length" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {responseOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-sm text-muted-foreground mt-2">
                            {responseOptions.find(option => option.value === field.value)?.description}
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="business">
                <Card>
                  <CardHeader>
                    <CardTitle>Business Information</CardTitle>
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
                    
                    <FormField
                      control={form.control}
                      name="legal_disclaimer"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Legal Disclaimer</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Legal disclaimer to display in chat interface" 
                              className="min-h-24"
                              {...field}
                              value={field.value || ''}
                              disabled={isLoading} 
                            />
                          </FormControl>
                          <FormMessage />
                          <p className="text-xs text-muted-foreground mt-1">
                            This text will appear at the bottom of the chat interface.
                          </p>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="contact">
                <Card>
                  <CardHeader>
                    <CardTitle>Contact Information</CardTitle>
                    <CardDescription>
                      Provide contact details for your organization
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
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
              </TabsContent>
            </Tabs>
            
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

export default OrganizationSettings;
