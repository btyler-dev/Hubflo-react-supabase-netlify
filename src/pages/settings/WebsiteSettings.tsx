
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
import { Globe, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import WebsiteCrawler from "@/components/settings/WebsiteCrawler";
import { useAutoSave } from "@/hooks/useAutoSave";

const websiteSchema = z.object({
  website: z.string().url("Invalid URL").optional().or(z.literal("")),
  website_content: z.string().optional(),
});

type FormValues = z.infer<typeof websiteSchema>;

const WebsiteSettings = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(websiteSchema),
    defaultValues: {
      website: organization?.website || "",
      website_content: organization?.website_content || "",
    },
  });

  // Update form values when organization data changes
  useEffect(() => {
    if (organization) {
      form.reset({
        website: organization.website || "",
        website_content: organization.website_content || "",
      });
    }
  }, [organization, form]);

  const saveChanges = async (data: FormValues) => {
    if (!organization?.id) return false;
    
    try {
      // Update the organization
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          website: data.website || null,
          website_content: data.website_content || null,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();
      
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update website settings",
        description: error.message || "An unexpected error occurred.",
      });
      return false;
    }
  };

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const values = form.getValues();
      setIsLoading(true);
      await saveChanges(values);
      setIsLoading(false);
    },
    debounceMs: 1500,
    successMessage: "Website settings saved automatically",
    errorMessage: "Failed to auto-save website settings",
  });

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);
    await saveChanges(data);
    setIsLoading(false);
  };

  const handleContentExtracted = (content: string) => {
    form.setValue("website_content", content);
    setDirty();
  };

  return (
    <div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Website Settings</CardTitle>
              <CardDescription>
                Manage your organization's website information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website URL</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="https://example.com" 
                          className="pl-10"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading} 
                          onChange={(e) => {
                            field.onChange(e);
                            setDirty();
                          }}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="website_content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website Content</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Content from your website that will be used for AI context" 
                        className="min-h-32"
                        {...field}
                        value={field.value || ''}
                        disabled={isLoading} 
                        onChange={(e) => {
                          field.onChange(e);
                          setDirty();
                        }}
                      />
                    </FormControl>
                    <p className="text-sm text-muted-foreground mt-1">
                      This content will be used to provide context for AI agents about your website
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="border-t pt-4 mt-4">
                <h3 className="text-sm font-medium mb-2">Extract Content from Website</h3>
                <WebsiteCrawler 
                  websiteUrl={form.watch("website")} 
                  onContentExtracted={handleContentExtracted} 
                />
              </div>
            </CardContent>
          </Card>
          
          <Button type="submit" className="w-full" disabled={isLoading || isSaving}>
            {isLoading || isSaving ? (
              <span className="flex items-center gap-1">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {isSaving ? "Auto-saving..." : "Saving..."}
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Save className="h-4 w-4" />
                Save Changes
              </span>
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
};

export default WebsiteSettings;
