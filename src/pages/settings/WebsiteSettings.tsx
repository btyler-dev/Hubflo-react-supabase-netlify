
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
import { Globe, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import WebsiteCrawler from "@/components/settings/WebsiteCrawler";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Spinner } from "@/components/ui/spinner";
import { useCreateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";

const websiteSchema = z.object({
  website: z.string().url("Invalid URL").optional().or(z.literal("")),
  website_content: z.string().optional(),
});

type FormValues = z.infer<typeof websiteSchema>;

const WebsiteSettings = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { createItem: createKnowledgeItem } = useCreateKnowledgeItem();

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

  const saveChanges = async (data: FormValues): Promise<boolean> => {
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
      const result = await saveChanges(values);
      setIsLoading(false);
      return result;
    },
    debounceMs: 1500,
    successMessage: "Website settings saved automatically",
    errorMessage: "Failed to auto-save website settings",
  });

  const handleContentExtracted = (content: string) => {
    form.setValue("website_content", content);
    setDirty();
  };

  const createKnowledgeSnippets = async (snippets: any[]) => {
    if (!snippets || snippets.length === 0) return;

    try {
      // Create knowledge snippets one by one
      for (const snippet of snippets) {
        await createKnowledgeItem({
          title: snippet.title,
          type: "snippet",
          content: snippet.content,
          description: "Generated from website content"
        });
      }
      
      toast({
        title: "Knowledge Snippets Created",
        description: `${snippets.length} knowledge snippets have been created.`,
      });
    } catch (error: any) {
      console.error("Error creating knowledge snippets:", error);
      toast({
        variant: "destructive",
        title: "Failed to create knowledge snippets",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  const createRules = async (rules: any[]) => {
    if (!rules || rules.length === 0 || !organization?.id) return;

    try {
      // Insert rules into the database
      const { error } = await supabase
        .from("rules")
        .insert(
          rules.map(rule => ({
            organization_id: organization.id,
            when_condition: rule.when_condition,
            then_action: rule.then_action
          }))
        );

      if (error) throw error;
      
      toast({
        title: "Rules Created",
        description: `${rules.length} rules have been created.`,
      });
    } catch (error: any) {
      console.error("Error creating rules:", error);
      toast({
        variant: "destructive",
        title: "Failed to create rules",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  const generateSettingsWithAI = async () => {
    const websiteUrl = form.getValues("website");
    
    if (!websiteUrl) {
      toast({
        variant: "destructive",
        title: "Website URL required",
        description: "Please enter a website URL first.",
      });
      return;
    }

    try {
      setIsGenerating(true);
      
      const { data, error } = await supabase.functions.invoke('generate-organization-profile', {
        body: {
          organizationName: organization?.name || '',
          websiteUrl
        }
      });
      
      if (error) throw error;
      
      if (data) {
        // Save to the database
        if (organization?.id) {
          const updateData: any = {};
          
          // Only update fields that were returned by the AI
          if (data.description) updateData.description = data.description;
          if (data.business_overview) updateData.business_overview = data.business_overview;
          if (data.services_overview) updateData.services_overview = data.services_overview;
          if (data.general_instructions) updateData.general_instructions = data.general_instructions;
          if (data.general_restrictions) updateData.general_restrictions = data.general_restrictions;
          if (data.tone_of_voice) updateData.tone_of_voice = data.tone_of_voice;
          if (data.brand_color) updateData.brand_color = data.brand_color;
          if (data.contact_info) updateData.contact_info = data.contact_info;
          
          if (Object.keys(updateData).length > 0) {
            const { error: updateError } = await supabase
              .from("organizations")
              .update(updateData)
              .eq("id", organization.id);
            
            if (updateError) throw updateError;
            
            // Refresh the profile
            await refreshProfile();
          }
          
          // Create knowledge snippets if they were generated
          if (data.knowledge_snippets && data.knowledge_snippets.length > 0) {
            await createKnowledgeSnippets(data.knowledge_snippets);
          }
          
          // Create rules if they were generated
          if (data.rules && data.rules.length > 0) {
            await createRules(data.rules);
          }
        }
        
        toast({
          title: "AI Generation Complete",
          description: "Organization settings, knowledge snippets, and rules have been generated and saved.",
        });
      }
    } catch (error: any) {
      console.error("Error generating settings:", error);
      toast({
        variant: "destructive",
        title: "Failed to generate settings",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div>
      <Form {...form}>
        <form className="space-y-4">
          <Card>
            <CardContent className="space-y-4 p-3 md:p-4 lg:p-5">
              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-700">Website URL</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="https://example.com" 
                          className="pl-10"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading || isSaving} 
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
              
              <div className="mt-4">
                <Button
                  type="button"
                  onClick={generateSettingsWithAI}
                  disabled={isGenerating || !form.getValues("website") || isLoading || isSaving}
                  className="flex items-center gap-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-4 py-2 rounded-md font-medium text-sm"
                >
                  {isGenerating ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {isGenerating ? "Generating..." : "Generate Settings with AI"}
                </Button>
                {!form.getValues("website") && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Enter a website URL to enable AI generation
                  </p>
                )}
              </div>
              
              <FormField
                control={form.control}
                name="website_content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-700">Website Content</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Content from your website that will be used for AI context" 
                        className="min-h-32"
                        {...field}
                        value={field.value || ''}
                        disabled={isLoading || isSaving} 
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
              
              <div className="border-t pt-4 mt-2">
                <h3 className="text-lg md:text-xl font-medium text-gray-800 mb-2 mt-4">Extract Content from Website</h3>
                <WebsiteCrawler 
                  websiteUrl={form.watch("website")} 
                  onContentExtracted={handleContentExtracted} 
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

export default WebsiteSettings;
