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
import { ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";
import { FirecrawlService } from "@/utils/FirecrawlService";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const generalSetupSchema = z.object({
  name: z.string().min(2, { message: "Organization name must be at least 2 characters" }),
  business_overview: z.string().optional(),
  services_overview: z.string().optional(),
  contact_email: z.string().email("Invalid email").optional().or(z.literal("")),
  contact_phone: z.string().optional(),
  contact_website: z.string().url("Invalid URL").optional().or(z.literal("")),
  
  general_instructions: z.string().optional(),
  general_restrictions: z.string().optional(),
  
  website_content: z.string().optional(),
  
  legal_disclaimer: z.string().optional(),
  
  tone_of_voice: z.string().optional(),
  response_length: z.string().optional(),
});

type FormValues = z.infer<typeof generalSetupSchema>;

const GeneralSetupPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCrawling, setIsCrawling] = useState(false);
  const [showLoader, setShowLoader] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [showWebsiteContent, setShowWebsiteContent] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  const generationMessages = [
    "Extracting content from your website",
    "Understanding your business",
    "Extracting contact information",
    "Crafting instructions for your agents"
  ];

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

  const form = useForm<FormValues>({
    resolver: zodResolver(generalSetupSchema),
    defaultValues: {
      name: organization?.name || "",
      business_overview: organization?.business_overview || "",
      services_overview: organization?.services_overview || "",
      contact_email: organization?.contact_info?.email || "",
      contact_phone: organization?.contact_info?.phone || "",
      contact_website: organization?.contact_info?.website || "",
      general_instructions: organization?.general_instructions || "",
      general_restrictions: organization?.general_restrictions || "",
      website_content: organization?.website_content || "",
      legal_disclaimer: organization?.legal_disclaimer || "",
      tone_of_voice: organization?.tone_of_voice || "Professional",
      response_length: organization?.response_length || "Balanced",
    },
  });

  useEffect(() => {
    if (organization) {
      form.reset({
        name: organization.name || "",
        business_overview: organization.business_overview || "",
        services_overview: organization.services_overview || "",
        contact_email: organization.contact_info?.email || "",
        contact_phone: organization.contact_info?.phone || "",
        contact_website: organization.contact_info?.website || "",
        general_instructions: organization.general_instructions || "",
        general_restrictions: organization.general_restrictions || "",
        website_content: organization.website_content || "",
        legal_disclaimer: organization.legal_disclaimer || "",
        tone_of_voice: organization?.tone_of_voice || "Professional",
        response_length: organization?.response_length || "Balanced",
      });
    }
  }, [organization, form]);

  const saveChanges = async (data: FormValues): Promise<boolean> => {
    if (!organization?.id) return false;
    
    try {
      console.log("Auto-saving changes...", data);
      const contact_info = {
        email: data.contact_email || null,
        phone: data.contact_phone || null,
        website: data.contact_website || null,
      };
      
      const selectedTone = toneOptions.find(option => option.value === data.tone_of_voice);
      const tone_of_voice_description = selectedTone?.description || null;
      
      const selectedLength = responseOptions.find(option => option.value === data.response_length);
      const response_length_description = selectedLength?.description || null;

      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          name: data.name,
          description: data.description || null,
          business_overview: data.business_overview || null,
          services_overview: data.services_overview || null,
          contact_info,
          general_instructions: data.general_instructions || null,
          general_restrictions: data.general_restrictions || null,
          website_content: data.website_content || null,
          legal_disclaimer: data.legal_disclaimer || null,
          tone_of_voice: data.tone_of_voice || "Professional",
          tone_of_voice_description,
          response_length: data.response_length || "Balanced",
          response_length_description,
        })
        .eq("id", organization.id);

      if (updateError) {
        console.error("Error auto-saving changes:", updateError);
        throw updateError;
      }
      
      await refreshProfile();
      
      console.log("Auto-save successful, profile refreshed");
      return true;
    } catch (error) {
      console.error("Error saving changes:", error);
      return false;
    }
  };

  const { isSaving, setDirty, forceSave } = useAutoSave({
    onSave: async () => {
      return await saveChanges(form.getValues());
    },
    successMessage: "Settings saved automatically",
    errorMessage: "Failed to auto-save settings",
    debounceMs: 2000,
  });

  useEffect(() => {
    const subscription = form.watch(() => {
      console.log("Form changed, marking as dirty");
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [form, setDirty]);

  const onSubmit = async (data: FormValues) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      const contact_info = {
        email: data.contact_email || null,
        phone: data.contact_phone || null,
        website: data.contact_website || null,
      };
      
      const selectedTone = toneOptions.find(option => option.value === data.tone_of_voice);
      const tone_of_voice_description = selectedTone?.description || null;
      
      const selectedLength = responseOptions.find(option => option.value === data.response_length);
      const response_length_description = selectedLength?.description || null;

      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          name: data.name,
          description: data.description || null,
          business_overview: data.business_overview || null,
          services_overview: data.services_overview || null,
          contact_info,
          general_instructions: data.general_instructions || null,
          general_restrictions: data.general_restrictions || null,
          website_content: data.website_content || null,
          legal_disclaimer: data.legal_disclaimer || null,
          tone_of_voice: data.tone_of_voice || "Professional",
          tone_of_voice_description,
          response_length: data.response_length || "Balanced",
          response_length_description,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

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

  const handleCrawlWebsite = async (websiteUrl: string): Promise<string | null> => {
    if (!websiteUrl) {
      toast({
        variant: "destructive",
        title: "Website URL Required",
        description: "Please enter a valid website URL before crawling.",
      });
      return null;
    }
    
    setIsCrawling(true);
    
    try {
      console.log(`Attempting to extract content from: ${websiteUrl}`);
      
      const result = await FirecrawlService.crawlWebsite(websiteUrl);
      
      if (result.success && result.data) {
        const allContent = result.data.data
          .filter(item => item.markdown)
          .map(item => item.markdown)
          .join("\n\n---\n\n");
        
        if (allContent) {
          console.log("Content extracted successfully, length:", allContent.length);
          form.setValue("website_content", allContent);
          setDirty();
          
          await saveChanges(form.getValues());
          
          toast({
            title: "Content Extracted",
            description: "Website content has been successfully extracted and added to the content field.",
          });
          
          return allContent;
        } else {
          console.warn("No content was found in the crawl results");
          toast({
            title: "No Content Found",
            description: "The crawl completed successfully, but no content was found.",
          });
          return null;
        }
      } else {
        console.error("Crawl failed:", result.error);
        toast({
          variant: "destructive",
          title: "Crawl Failed",
          description: result.error || "Failed to crawl website. Please try again.",
        });
        return null;
      }
    } catch (error: any) {
      console.error("Unexpected error during crawl:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "An unexpected error occurred. Please try again.",
      });
      return null;
    } finally {
      setIsCrawling(false);
    }
  };

  const handleGenerateWithAI = async () => {
    if (!organization?.id) return;
    
    setIsGenerating(true);
    setShowLoader(true);
    setGenerationStep(0);
    
    try {
      const websiteUrl = form.getValues('contact_website');
      let websiteContent = form.getValues('website_content');
      
      if (websiteUrl && !websiteContent) {
        console.log("Crawling website first before generating...");
        setIsCrawling(true);
        setGenerationStep(0); // Extracting content step
        const extractedContent = await handleCrawlWebsite(websiteUrl);
        if (extractedContent) {
          websiteContent = extractedContent;
        } else {
          console.log("Website crawl didn't return content, proceeding with generation anyway...");
        }
        setIsCrawling(false);
      }
      
      // Validate content length
      if (websiteContent && websiteContent.length < 50) {
        throw new Error("Website content is too short to generate a meaningful profile. Please provide more content or try crawling your website again.");
      }
      
      console.log("Generating with AI using:", { 
        organizationName: organization.name || '',
        websiteUrl: websiteUrl || null,
        websiteContentLength: websiteContent ? websiteContent.length : 0
      });
      
      setGenerationStep(1); // Understanding business step
      
      // First API call with detailed error handling
      let response;
      try {
        console.log("Invoking generate-organization-profile edge function");
        response = await supabase.functions.invoke('generate-organization-profile', {
          body: { 
            organizationName: organization.name || '',
            websiteUrl: websiteUrl || null,
            websiteContent: websiteContent || null
          }
        });
      } catch (error) {
        console.error("Error invoking generate-organization-profile:", error);
        // Show more specific error message for network issues
        const errorMessage = error.message || "Unknown error";
        if (errorMessage.includes("Network") || errorMessage.includes("fetch")) {
          throw new Error(`Network error when connecting to Edge Function. Please check your internet connection.`);
        } else {
          throw new Error(`Failed to invoke Edge Function: ${errorMessage}`);
        }
      }
      
      if (response.error) {
        console.error("Error response from generate-organization-profile:", response.error);
        
        // Try to parse more detailed error from response if possible
        let detailedError = "Unknown error";
        if (typeof response.error === 'object' && response.error !== null) {
          detailedError = JSON.stringify(response.error);
        } else if (typeof response.error === 'string') {
          detailedError = response.error;
        }
        
        throw new Error(`Edge Function error: ${detailedError}`);
      }
      
      const data = response.data;
      if (!data) {
        console.error("No data returned from generate-organization-profile");
        throw new Error("No data returned from Edge Function");
      }
      
      if (!data.success) {
        console.error("Edge function reported failure:", data.error);
        throw new Error(`Edge Function reported failure: ${data.error || "Unknown error"}`);
      }
      
      setGenerationStep(2); // Extracting contact info step
      
      await new Promise(resolve => setTimeout(resolve, 2000)); // Artificial delay for better UX
      
      console.log("AI generation response:", data);
      
      // Update form values with AI generated content
      form.setValue('description', data.description || form.getValues('description'));
      form.setValue('business_overview', data.business_overview || form.getValues('business_overview'));
      form.setValue('services_overview', data.services_overview || form.getValues('services_overview'));
      form.setValue('general_instructions', data.general_instructions || form.getValues('general_instructions'));
      form.setValue('general_restrictions', data.general_restrictions || form.getValues('general_restrictions'));
      
      if (data.contact_info) {
        if (data.contact_info.email) {
          form.setValue('contact_email', data.contact_info.email);
        }
        if (data.contact_info.phone) {
          form.setValue('contact_phone', data.contact_info.phone);
        }
      }
      
      setDirty();
      
      setGenerationStep(3); // Crafting instructions step
      
      // Process knowledge snippets
      if (data.knowledge_snippets && data.knowledge_snippets.length > 0) {
        console.log(`Creating ${data.knowledge_snippets.length} knowledge snippets...`);
        
        const { error: deleteError } = await supabase
          .from('knowledge_items')
          .delete()
          .eq('organization_id', organization.id);
          
        if (deleteError) {
          console.error("Error deleting existing knowledge items:", deleteError);
        }
        
        for (const snippet of data.knowledge_snippets) {
          const { error: knowledgeError } = await supabase
            .from('knowledge_items')
            .insert({
              organization_id: organization.id,
              type: 'snippet',
              title: snippet.title,
              content: snippet.content,
              is_active: true
            });
            
          if (knowledgeError) {
            console.error(`Error creating knowledge snippet "${snippet.title}":`, knowledgeError);
          }
        }
      }
      
      // Process rules
      if (data.rules && data.rules.length > 0) {
        console.log(`Creating ${data.rules.length} rules...`);
        
        const { error: deleteRulesError } = await supabase
          .from('rules')
          .delete()
          .eq('organization_id', organization.id);
          
        if (deleteRulesError) {
          console.error("Error deleting existing rules:", deleteRulesError);
        }
        
        for (const rule of data.rules) {
          const { error: ruleError } = await supabase
            .from('rules')
            .insert({
              organization_id: organization.id,
              when_condition: rule.when_condition,
              then_action: rule.then_action
            });
            
          if (ruleError) {
            console.error(`Error creating rule "${rule.when_condition}":`, ruleError);
          }
        }
      }
      
      await refreshProfile();
      
      // Artificial delay to show the final step before completion
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Move to completion step (which is messages.length)
      setGenerationStep(generationMessages.length);
      
      toast({
        title: "AI Generation Complete",
        description: "Your organization profile has been generated using AI and saved to your organization.",
      });
    } catch (error) {
      console.error("Error in handleGenerateWithAI:", error);
      
      // Show more specific error message based on the error
      let errorMessage = error instanceof Error ? error.message : "Failed to generate organization profile with AI.";
      
      // Check for specific error types
      if (errorMessage.includes("website content is too short")) {
        errorMessage = "Website content is too short. Please provide more detailed content or try crawling your website again.";
      } else if (errorMessage.includes("OpenAI API")) {
        errorMessage = "Error communicating with AI service. Please try again later.";
      }
      
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: errorMessage,
      });
      setShowLoader(false);
      setIsGenerating(false);
    }
  };

  const handleLoaderComplete = () => {
    setShowLoader(false);
    setIsGenerating(false);
    window.location.reload();
  };

  return (
    <MainLayout>
      <SettingsLayout 
        title="General Setup" 
        description="Configure your organization's general settings, business information, and AI behavior">
        <Form {...form}>
          <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-6">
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
                  
                  <div className="flex justify-center">
                    <Button
                      type="button"
                      onClick={handleGenerateWithAI}
                      disabled={isGenerating || isCrawling}
                      className="w-full flex items-center gap-2"
                    >
                      {isGenerating || isCrawling ? (
                        <span className="flex items-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          {isCrawling ? "Crawling Website..." : "Generating..."}
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4" />
                          Generate Setup with AI
                        </span>
                      )}
                    </Button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <FormLabel className="text-base">Website Content</FormLabel>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 p-0"
                        onClick={() => setShowWebsiteContent(!showWebsiteContent)}
                      >
                        {showWebsiteContent ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                        <span className="sr-only">
                          {showWebsiteContent ? "Hide content" : "Show content"}
                        </span>
                      </Button>
                    </div>
                    <Switch
                      checked={showWebsiteContent}
                      onCheckedChange={setShowWebsiteContent}
                    />
                  </div>
                  
                  {showWebsiteContent && (
                    <FormField
                      control={form.control}
                      name="website_content"
                      render={({ field }) => (
                        <FormItem>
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
                  )}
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
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">AI Behavior</h3>
                  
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
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">Legal Information</h3>
                  
                  <FormField
                    control={form.control}
                    name="legal_disclaimer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Legal Disclaimer</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter a legal disclaimer that will appear in the chat interface" 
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
            </div>
            
            <div className="flex justify-between">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => forceSave()} 
                disabled={isSaving || !form.formState.isDirty}
              >
                Save Changes
              </Button>
              
              {isSaving && (
                <span className="text-sm text-muted-foreground flex items-center">
                  <div className="h-3 w-3 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Auto-saving...
                </span>
              )}
            </div>
          </form>
        </Form>
        
        <FullScreenLoader
          isOpen={showLoader}
          onComplete={handleLoaderComplete}
          messages={generationMessages}
          completionDelay={1500}
          forcedStep={generationStep}
        />
      </SettingsLayout>
    </MainLayout>
  );
};

export default GeneralSetupPage;
