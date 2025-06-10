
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
import { Globe, Sparkles, Database } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Spinner } from "@/components/ui/spinner";
import { useCreateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { FirecrawlService } from "@/utils/FirecrawlService";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";

const websiteSchema = z.object({
  website: z.string().url("Invalid URL").optional().or(z.literal("")),
  website_content: z.string().optional(),
});

type FormValues = z.infer<typeof websiteSchema>;

const WebsiteSettings = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isFetchingBrand, setIsFetchingBrand] = useState(false);
  const [showLoader, setShowLoader] = useState(false);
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

  const createKnowledgeSnippets = async (snippets: any[]) => {
    if (!snippets || snippets.length === 0) return;

    try {
      console.log("Creating knowledge snippets:", snippets.length);
      
      // Create knowledge snippets one by one
      for (const snippet of snippets) {
        await createKnowledgeItem({
          title: snippet.title,
          type: "snippet",
          content: snippet.content,
          description: "Generated from website content"
        });
      }
      
      console.log(`Successfully created ${snippets.length} knowledge snippets`);
    } catch (error: any) {
      console.error("Error creating knowledge snippets:", error);
      throw new Error(`Failed to create knowledge snippets: ${error.message}`);
    }
  };

  const createRules = async (rules: any[]) => {
    if (!rules || rules.length === 0 || !organization?.id) return;

    try {
      console.log("Creating rules:", rules.length);
      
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
      
      console.log(`Successfully created ${rules.length} rules`);
    } catch (error: any) {
      console.error("Error creating rules:", error);
      throw new Error(`Failed to create rules: ${error.message}`);
    }
  };

  // Function to crawl the website and extract content
  const extractWebsiteContent = async (websiteUrl: string): Promise<string | null> => {
    if (!websiteUrl) {
      toast({
        variant: "destructive",
        title: "Website URL Required",
        description: "Please enter a valid website URL before crawling.",
      });
      return null;
    }
    
    try {
      // Log the extraction attempt
      console.log(`Attempting to extract content from: ${websiteUrl}`);
      
      const result = await FirecrawlService.crawlWebsite(websiteUrl);
      
      if (result.success && result.data) {
        // Extract markdown content from all crawled pages
        const allContent = result.data.data
          ?.filter(item => item.markdown)
          .map(item => item.markdown)
          .join("\n\n---\n\n");
        
        if (allContent) {
          console.log("Content extracted successfully, length:", allContent.length);
          
          // Update form and save content
          form.setValue("website_content", allContent);
          await saveChanges({
            ...form.getValues(),
            website_content: allContent
          });
          
          return allContent;
        } else {
          console.warn("No content was found in the crawl results");
          throw new Error("No content was found in the crawl results");
        }
      } else {
        console.error("Crawl failed:", result.error);
        throw new Error(result.error || "Failed to crawl website");
      }
    } catch (error) {
      console.error("Unexpected error during crawl:", error);
      throw error;
    }
  };

  // Combined function to extract content and generate AI setup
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
      setShowLoader(true);
      
      // Step 1: Extract website content
      const extractedContent = await extractWebsiteContent(websiteUrl);
      
      // Continue only if content was successfully extracted
      if (!extractedContent) {
        throw new Error("Website content extraction failed");
      }
      
      // Refresh the form values with the latest website content
      const updatedValues = form.getValues();
      
      // Step 2: Generate organization profile with the extracted content
      console.log("Calling generate-organization-profile with:", {
        organizationName: organization?.name || '',
        websiteContent: updatedValues.website_content || extractedContent
      });
      
      const { data, error } = await supabase.functions.invoke('generate-organization-profile', {
        body: {
          organizationName: organization?.name || '',
          websiteContent: updatedValues.website_content || extractedContent
        }
      });
      
      if (error) {
        console.error("Error from generate-organization-profile:", error);
        throw error;
      }
      
      console.log("Response from generate-organization-profile:", data);
      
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
          
          console.log("Updating organization with:", updateData);
          
          if (Object.keys(updateData).length > 0) {
            const { error: updateError } = await supabase
              .from("organizations")
              .update(updateData)
              .eq("id", organization.id);
            
            if (updateError) {
              console.error("Error updating organization:", updateError);
              throw updateError;
            }
          }
          
          // Create knowledge snippets if they were generated
          if (data.knowledge_snippets && data.knowledge_snippets.length > 0) {
            console.log("Creating knowledge snippets:", data.knowledge_snippets);
            await createKnowledgeSnippets(data.knowledge_snippets);
          } else {
            console.warn("No knowledge snippets were generated");
          }
          
          // Create rules if they were generated
          if (data.rules && data.rules.length > 0) {
            console.log("Creating rules:", data.rules);
            await createRules(data.rules);
          } else {
            console.warn("No rules were generated");
          }
          
          // Refresh the profile at the end to get all the updated data
          await refreshProfile();
        }
      } else {
        throw new Error("No data returned from AI generation");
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
      // We don't close the loader here, it will be closed automatically
      // after the completion animation is shown
    }
  };

  // Brand Fetch function to get brand data
  const fetchBrandData = async () => {
    const websiteUrl = form.getValues("website");
    
    if (!websiteUrl) {
      toast({
        variant: "destructive",
        title: "Website URL Required",
        description: "Please enter a valid website URL to fetch brand data.",
      });
      return;
    }

    if (!organization?.id) {
      toast({
        variant: "destructive",
        title: "Organization Required",
        description: "No organization found. Please ensure you're logged in.",
      });
      return;
    }

    setIsFetchingBrand(true);

    try {
      console.log("Calling Brand Fetch with:", {
        organizationId: organization.id,
        websiteUrl: websiteUrl
      });

      const { data, error } = await supabase.functions.invoke('generate-organization-profile', {
        body: {
          organizationId: organization.id,
          websiteUrl: websiteUrl
        }
      });

      if (error) {
        console.error("Error from Brand Fetch:", error);
        throw error;
      }

      console.log("Response from Brand Fetch:", data);

      if (data && data.success) {
        toast({
          title: "Brand data updated successfully!",
          description: `Updated ${data.updated_fields?.length || 0} fields: ${data.updated_fields?.join(', ') || 'none'}`,
        });

        // Refresh the profile to show updated data
        await refreshProfile();
      } else {
        throw new Error(data?.error || "No data returned from Brand Fetch");
      }
    } catch (error: any) {
      console.error("Error fetching brand data:", error);
      toast({
        variant: "destructive",
        title: "Failed to fetch brand data",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsFetchingBrand(false);
    }
  };

  const handleGenerationComplete = () => {
    setShowLoader(false);
    
    // Reload the page to show all the updated data
    window.location.reload();
  };

  const generationMessages = [
    "Extracting content from your website",
    "Understanding your business",
    "Extracting contact information",
    "Crafting instructions for your agents"
  ];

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
                          disabled={isLoading || isSaving || isGenerating} 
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
              
              <div className="mt-4 space-y-3">
                <div className="flex gap-3">
                  <Button
                    type="button"
                    onClick={generateSettingsWithAI}
                    disabled={isGenerating || !form.getValues("website") || isLoading || isSaving || isFetchingBrand}
                    className="flex items-center gap-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-4 py-2 rounded-md font-medium text-sm"
                  >
                    {isGenerating ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {isGenerating ? "Generating..." : "Generate Settings with AI"}
                  </Button>
                  
                  <Button
                    type="button"
                    onClick={fetchBrandData}
                    disabled={isFetchingBrand || !form.getValues("website") || isLoading || isSaving || isGenerating}
                    className="flex items-center gap-2 bg-green-50 text-green-600 hover:bg-green-100 px-4 py-2 rounded-md font-medium text-sm"
                  >
                    {isFetchingBrand ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <Database className="h-4 w-4" />
                    )}
                    {isFetchingBrand ? "Fetching..." : "Fetch Brand Data"}
                  </Button>
                </div>
                
                {!form.getValues("website") && (
                  <p className="text-sm text-muted-foreground">
                    Enter a website URL to enable brand data fetching and AI generation
                  </p>
                )}
                
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">
                    <strong>Generate Settings with AI:</strong> Crawls your website, extracts content, and generates AI settings automatically.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    <strong>Fetch Brand Data:</strong> Gets brand information (logo, colors, employee count, location) from Brand Fetch API.
                  </p>
                </div>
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
                        disabled={isLoading || isSaving || isGenerating} 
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

      <FullScreenLoader 
        isOpen={showLoader}
        onComplete={handleGenerationComplete}
        messages={generationMessages}
        completionDelay={2000}
      />
    </div>
  );
};

export default WebsiteSettings;
