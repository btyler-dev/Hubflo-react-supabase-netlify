import { useState, useEffect, useCallback } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Upload,
  Building,
  Image,
  Settings,
  Brain,
  Info,
  Phone,
  Link as LinkIcon,
  Palette,
  Wand2,
  Globe,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import SettingsLayout from "@/components/settings/SettingsLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Json } from "@/types/database.types";
import { useAutoSave } from "@/hooks/useAutoSave";
import { FirecrawlService } from "@/utils/FirecrawlService";
import { Switch } from "@/components/ui/switch";
import { industryService } from "@/services/industryService";
import AddKnowledgeItemDialog from "@/components/knowledge/AddKnowledgeItemDialog";
import { useKnowledgeItems } from "@/hooks/knowledge/useKnowledgeItems";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const generalSetupSchema = z.object({
  name: z
    .string()
    .min(2, { message: "Organization name must be at least 2 characters" }),
  industry_id: z.string().optional(),
  // hubflo_api_key: z.string().optional(),
  brand_color: z
    .string()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
      message: "Please enter a valid hex color code (e.g., #3B82F6)",
    })
    .default("#3B82F6")
    .optional(),
  business_overview: z.string().optional(),
  services_overview: z.string().optional(),
  legal_disclaimer: z.string().optional(),
  contact_email: z.string().email("Invalid email").optional().or(z.literal("")),
  contact_phone: z.string().optional(),
  contact_website: z.string().url("Invalid URL").optional().or(z.literal("")),
  tone_of_voice: z.string().optional(),
  response_length: z.string().optional(),
  general_instructions: z.string().optional(),
  general_restrictions: z.string().optional(),
  website_content: z.string().optional(),
});

type FormValues = z.infer<typeof generalSetupSchema>;

const toneOptions = [
  {
    value: "Professional",
    label: "Professional",
    description:
      "Use formal language, avoid casual expressions, maintain a business-appropriate tone at all times. Be respectful, precise, and thorough while avoiding humor or personal anecdotes.",
  },
  {
    value: "Friendly",
    label: "Friendly",
    description:
      "Adopt a warm, approachable tone that balances professionalism with conversational friendliness. Use occasional light humor where appropriate and show empathy in responses. Aim to sound like a helpful colleague.",
  },
  {
    value: "Casual",
    label: "Casual",
    description:
      "Use relaxed, everyday language that feels conversational and informal. Feel free to use common expressions, contractions, and a more personal tone. Be friendly and relatable while remaining respectful.",
  },
  {
    value: "Technical",
    label: "Technical",
    description:
      "Employ precise terminology and detailed explanations. Prioritize accuracy and thoroughness over simplicity. Use industry-standard terms and concepts, and provide context for technical information.",
  },
  {
    value: "Empathetic",
    label: "Empathetic",
    description:
      "Focus on understanding and acknowledging user feelings. Use supportive language, validate concerns, and demonstrate active listening. Show compassion and patience in all interactions.",
  },
];

const responseOptions = [
  {
    value: "Balanced",
    label: "Balanced",
    description:
      "Provide comprehensive answers that cover all necessary details while remaining concise. Aim for 2-3 paragraphs for complex questions, with bulleted lists where appropriate. Strike a balance between thoroughness and brevity.",
  },
  {
    value: "Concise",
    label: "Concise",
    description:
      "Keep responses brief and to the point. Use short paragraphs, focus only on the most essential information, and minimize examples unless specifically requested. Ideal for busy users who need quick answers.",
  },
  {
    value: "Detailed",
    label: "Detailed",
    description:
      "Provide thorough, comprehensive responses that explore all aspects of a question. Include examples, context, and additional relevant information. Use multiple paragraphs, lists, and structured information where helpful.",
  },
  {
    value: "Minimal",
    label: "Minimal",
    description:
      "Provide the shortest possible answers that still address the question. Use single sentences or very short paragraphs. Focus exclusively on answering exactly what was asked with no additional information.",
  },
  {
    value: "Comprehensive",
    label: "Comprehensive",
    description:
      "Deliver exhaustive responses that cover every angle of a topic. Include detailed explanations, multiple examples, potential alternatives, and related considerations. Prioritize completeness over brevity.",
  },
];

const GeneralSetupPage = () => {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [industries, setIndustries] = useState<any[]>([]);
  const [isLoadingIndustries, setIsLoadingIndustries] = useState(true);
  const { organization, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGenerationComplete, setIsGenerationComplete] = useState(false);
  const [isCrawling, setIsCrawling] = useState(false);
  const [showWebsiteContent, setShowWebsiteContent] = useState(false);
  const [initialFormValues, setInitialFormValues] = useState<FormValues | null>(
    null
  );
  const [showAddLinkDialog, setShowAddLinkDialog] = useState(false);
  const [showUpdateAgentUrlsModal, setShowUpdateAgentUrlsModal] =
    useState(false);

  // Fetch organization-level link knowledge items to check if website URL already exists
  const { items: linkItems } = useKnowledgeItems("link", null);

  const form = useForm<FormValues>({
    resolver: zodResolver(generalSetupSchema),
    defaultValues: {
      name: "",
      industry_id: "",
      // hubflo_api_key: "",
      brand_color: "#3B82F6",
      business_overview: "",
      services_overview: "",
      legal_disclaimer: "",
      contact_email: "",
      contact_phone: "",
      contact_website: "",
      tone_of_voice: "Professional",
      response_length: "Balanced",
      general_instructions: "",
      general_restrictions: "",
      website_content: "",
    },
  });

  // Check if organization website URL already exists as a knowledge item
  const websiteUrl = form.watch("contact_website");
  const hasExistingWebsiteItem = linkItems.some(
    (item) =>
      item.url &&
      websiteUrl &&
      item.url.toLowerCase() === websiteUrl.toLowerCase()
  );

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const values = form.getValues();
      return await onSubmit(values);
    },
    successMessage: "Settings saved automatically",
    errorMessage: "Failed to auto-save settings",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    const subscription = form.watch((value, { name, type }) => {
      if (!initialFormValues) return; // Don't trigger auto-save until initial values are set

      // Get the current form values
      const currentValues = form.getValues();

      // Check if any value has actually changed from initial values
      const hasChanges = Object.keys(currentValues).some((key) => {
        return (
          currentValues[key as keyof FormValues] !==
          initialFormValues[key as keyof FormValues]
        );
      });

      // Only trigger auto-save if there are actual changes
      if (hasChanges) {
        setInitialFormValues(currentValues);
        setDirty();
      }
    });

    return () => subscription.unsubscribe();
  }, [form, setDirty, initialFormValues]);

  // Load form data when organization changes
  useEffect(() => {
    if (organization) {
      const contactInfo = organization.contact_info as {
        email?: string;
        phone?: string;
        website?: string;
      } | null;
      // const hubfloApiKey = (organization as any)?.hubflo_api_key || "";

      const formValues = {
        name: organization.name || "",
        industry_id: organization.industry_id || "",
        // hubflo_api_key: hubfloApiKey,
        brand_color: organization.brand_color || "#3B82F6",
        business_overview: organization.business_overview || "",
        services_overview: organization.services_overview || "",
        legal_disclaimer: organization.legal_disclaimer || "",
        contact_email: contactInfo?.email || "",
        contact_phone: contactInfo?.phone || "",
        contact_website: contactInfo?.website || "",
        tone_of_voice: organization.tone_of_voice || "Professional",
        response_length: organization.response_length || "Balanced",
        general_instructions: organization.general_instructions || "",
        general_restrictions: organization.general_restrictions || "",
        website_content: organization.website_content || "",
      };

      // Set initial form values
      setInitialFormValues(formValues);

      // Reset form with new values
      form.reset(formValues);
      setIsLoading(false);
    } else {
      console.log("Waiting for organization data...");
    }
  }, [organization, form]);

  // Load industries on component mount
  useEffect(() => {
    const loadIndustries = async () => {
      setIsLoadingIndustries(true);
      const { data, error } = await industryService.getAllIndustries();
      if (error) {
        console.error("Failed to load industries:", error);
        toast({
          variant: "destructive",
          title: "Failed to load industries",
          description: error.message,
        });
      } else {
        setIndustries(data || []);
      }
      setIsLoadingIndustries(false);
    };

    loadIndustries();
  }, []);

  const onSubmit = async (data: FormValues, updateAgentUrls?: boolean) => {
    if (!organization?.id) {
      toast({ variant: "destructive", title: "Organization not found" });
      return;
    }

    setIsSubmitting(true);
    try {
      const contact_info = {
        email: data.contact_email || null,
        phone: data.contact_phone || null,
        website: data.contact_website || null,
      };

      let logoUrl = organization?.logo_url;
      if (logoFile) {
        const fileExt = logoFile.name.split(".").pop();
        const fileName = `${organization.id}-logo.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("organization_logos")
          .upload(fileName, logoFile, { upsert: true });
        if (uploadError) throw uploadError;
        const { data: publicUrlData } = supabase.storage
          .from("organization_logos")
          .getPublicUrl(fileName);
        logoUrl = publicUrlData.publicUrl;
      }

      let bannerUrl = organization?.banner_url;
      if (bannerFile) {
        const fileExt = bannerFile.name.split(".").pop();
        const fileName = `${organization.id}-banner.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("organization_logos")
          .upload(fileName, bannerFile, { upsert: true });
        if (uploadError) throw uploadError;
        const { data: publicUrlData } = supabase.storage
          .from("organization_logos")
          .getPublicUrl(fileName);
        bannerUrl = publicUrlData.publicUrl;
      }

      const selectedTone = toneOptions.find(
        (option) => option.value === data.tone_of_voice
      );
      const tone_of_voice_description = selectedTone?.description || null;

      const selectedLength = responseOptions.find(
        (option) => option.value === data.response_length
      );
      const response_length_description = selectedLength?.description || null;

      let updatePayload: any;
      if (updateAgentUrls) {
        updatePayload = { agent_url: data.name };
        const myChannel = supabase.channel("org-tracking");
        myChannel
          .send({
            type: "broadcast",
            event: "agent_url_changed",
            payload: { agent_url: data.name },
          })
          .then((resp) => console.log(resp));
      } else {
        updatePayload = {
          name: data.name,
          industry_id: data.industry_id || null,
          // hubflo_api_key: data.hubflo_api_key || null,
          brand_color: data.brand_color || null,
          logo_url: logoUrl,
          banner_url: bannerUrl,
          business_overview: data.business_overview || null,
          services_overview: data.services_overview || null,
          legal_disclaimer: data.legal_disclaimer || null,
          contact_info: contact_info as Json,
          tone_of_voice: data.tone_of_voice || "Professional",
          tone_of_voice_description,
          response_length: data.response_length || "Balanced",
          response_length_description,
          general_instructions: data.general_instructions || null,
          general_restrictions: data.general_restrictions || null,
          website_content: data.website_content || null,
        };
      }

      const { error: updateError } = await supabase
        .from("organizations")
        .update(updatePayload)
        .eq("id", organization.id);

      if (updateError) throw updateError;

      await refreshProfile();

      toast({
        title: "Settings updated",
        description:
          "Your organization settings have been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update settings",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsSubmitting(false);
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

  const handleCrawlWebsite = async (
    websiteUrl: string
  ): Promise<string | null> => {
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
        // Type check and ensure result.data has the expected structure
        const crawlData = result.data as any;
        if (crawlData && crawlData.data && Array.isArray(crawlData.data)) {
          const allContent = crawlData.data
            .filter((item: any) => item.markdown)
            .map((item: any) => item.markdown)
            .join("\n\n---\n\n");
          if (allContent) {
            console.log(
              "Content extracted successfully, length:",
              allContent.length
            );
            form.setValue("website_content", allContent);
            await onSubmit(form.getValues());
            toast({
              title: "Content Extracted",
              description:
                "Website content has been successfully extracted and added to the content field.",
            });
            return allContent;
          } else {
            console.warn("No content was found in the crawl results");
            toast({
              title: "No Content Found",
              description:
                "The crawl completed successfully, but no content was found.",
            });
            return null;
          }
        } else {
          console.warn("Unexpected data structure from crawl results");
          toast({
            title: "No Content Found",
            description:
              "The crawl completed successfully, but no content was found.",
          });
          return null;
        }
      } else {
        console.error("Crawl failed:", result.error);
        toast({
          variant: "destructive",
          title: "Crawl Failed",
          description:
            result.error || "Failed to crawl website. Please try again.",
        });
        return null;
      }
    } catch (error: any) {
      console.error("Unexpected error during crawl:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred. Please try again.",
      });
      return null;
    } finally {
      setIsCrawling(false);
    }
  };

  const handleExtractContent = () => {
    const websiteUrl = form.getValues("contact_website");
    if (!websiteUrl) {
      toast({
        variant: "destructive",
        title: "Website URL Required",
        description: "Please enter your website URL first.",
      });
      return;
    }

    setShowAddLinkDialog(true);
  };

  const handleAddLinkSuccess = () => {
    setShowAddLinkDialog(false);
    toast({
      title: "Website Content Extracted",
      description:
        "Your website content has been successfully added to your knowledge base.",
    });
  };

  const handleGenerateWithAI = async () => {
    if (!organization?.id) return;
    setIsGenerating(true);
    setIsGenerationComplete(false);

    try {
      const websiteUrl = form.getValues("contact_website");
      let websiteContent = form.getValues("website_content");
      if (websiteUrl && !websiteContent) {
        console.log("Crawling website first before generating...");
        setIsCrawling(true);
        const extractedContent = await handleCrawlWebsite(websiteUrl);
        if (extractedContent) {
          websiteContent = extractedContent;
        } else {
          console.log(
            "Website crawl didn't return content, proceeding with generation anyway..."
          );
        }
        setIsCrawling(false);
      }

      if (websiteContent && websiteContent.length < 50) {
        throw new Error(
          "Website content is too short to generate a meaningful profile. Please provide more content or try crawling your website again."
        );
      }

      console.log("Generating with AI using:", {
        organizationName: organization.name || "",
        websiteUrl: websiteUrl || null,
        websiteContentLength: websiteContent ? websiteContent.length : 0,
      });

      let response;
      try {
        console.log("Invoking generate-organization-profile edge function");
        response = await supabase.functions.invoke(
          "generate-organization-profile",
          {
            body: {
              organizationName: organization.name || "",
              websiteUrl: websiteUrl || null,
              websiteContent: websiteContent || null,
            },
          }
        );
      } catch (error) {
        console.error("Error invoking generate-organization-profile:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        if (
          errorMessage.includes("Network") ||
          errorMessage.includes("fetch")
        ) {
          throw new Error(
            `Network error when connecting to Edge Function. Please check your internet connection.`
          );
        } else {
          throw new Error(`Failed to invoke Edge Function: ${errorMessage}`);
        }
      }

      if (response.error) {
        console.error(
          "Error response from generate-organization-profile:",
          response.error
        );
        let detailedError = "Unknown error";
        if (typeof response.error === "object" && response.error !== null) {
          detailedError = JSON.stringify(response.error);
        } else if (typeof response.error === "string") {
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
        throw new Error(
          `Edge Function reported failure: ${data.error || "Unknown error"}`
        );
      }

      console.log("AI generation response:", data);

      form.setValue(
        "business_overview",
        data.business_overview || form.getValues("business_overview")
      );
      form.setValue(
        "services_overview",
        data.services_overview || form.getValues("services_overview")
      );
      form.setValue(
        "general_instructions",
        data.general_instructions || form.getValues("general_instructions")
      );
      form.setValue(
        "general_restrictions",
        data.general_restrictions || form.getValues("general_restrictions")
      );

      if (data.contact_info) {
        if (data.contact_info.email) {
          form.setValue("contact_email", data.contact_info.email);
        }
        if (data.contact_info.phone) {
          form.setValue("contact_phone", data.contact_info.phone);
        }
      }

      await refreshProfile();
      setIsGenerationComplete(true);
      setIsGenerating(false);

      toast({
        title: "AI Generation Complete",
        description:
          "Your organization profile has been generated using AI and saved.",
      });
    } catch (error) {
      console.error("Error in handleGenerateWithAI:", error);
      let errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to generate organization profile with AI.";
      if (errorMessage.includes("website content is too short")) {
        errorMessage =
          "Website content is too short. Please provide more detailed content or try crawling your website again.";
      } else if (errorMessage.includes("OpenAI API")) {
        errorMessage =
          "Error communicating with AI service. Please try again later.";
      }
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: errorMessage,
      });
      setIsGenerating(false);
      setIsGenerationComplete(false);
    }
  };

  if (isLoading) {
    return (
      <SettingsLayout
        title="General Setup"
        description="Configure your organization's general settings, business information, and AI behavior"
      >
        <div className="container mx-auto py-8 space-y-6 max-w-4xl">
          <Skeleton className="h-6 w-3/4 mb-6" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-60 w-full" />
        </div>
      </SettingsLayout>
    );
  }

  return (
    <SettingsLayout
      title="General Setup"
      description="Configure your organization's general settings, business information, and AI behavior"
    >
      <div className="max-w-4xl mx-auto">
        <Form {...form}>
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium">
                        Organization Name *
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Acme Inc."
                          {...field}
                          disabled={isGenerating || isSubmitting || isSaving}
                        />
                      </FormControl>
                      <FormMessage />
                      {organization?.name !== organization?.agent_url && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Just updated your organization name? You can update
                          all your agent URLs{" "}
                          <button
                            type="button"
                            className="underline text-blue-600 hover:text-blue-800"
                            onClick={() => setShowUpdateAgentUrlsModal(true)}
                          >
                            here
                          </button>
                        </div>
                      )}
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="industry_id"
                  render={({ field }) => (
                    <FormItem className="mt-6">
                      <FormLabel className="text-base font-medium">
                        Industry
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={
                          isGenerating ||
                          isSubmitting ||
                          isSaving ||
                          isLoadingIndustries
                        }
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                isLoadingIndustries
                                  ? "Loading industries..."
                                  : "Select your industry"
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {industries.map((industry) => (
                            <SelectItem key={industry.id} value={industry.id}>
                              {industryService.getDisplayName(industry)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="text-base font-medium">Website Integration</h3>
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
                          value={field.value || ""}
                          disabled={isGenerating || isCrawling || isSaving}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {/* Show button only if website URL exists and no existing knowledge item for that URL */}
                {websiteUrl && !hasExistingWebsiteItem && (
                  <div className="flex justify-center">
                    <Button
                      type="button"
                      onClick={handleExtractContent}
                      disabled={isSubmitting || isSaving}
                      className="w-full flex items-center gap-2"
                    >
                      <span className="flex items-center gap-2">
                        <Brain className="h-4 w-4" />
                        Extract content to train my agents
                      </span>
                    </Button>
                  </div>
                )}

                {/* Show info when URL already exists in knowledge base */}
                {websiteUrl && hasExistingWebsiteItem && (
                  <div className="flex justify-center">
                    <div className="w-full p-3 bg-green-50 border border-green-200 rounded-md">
                      <div className="flex items-center gap-2 text-green-700">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="text-sm">
                          Website content already added to knowledge base
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <FormLabel className="text-sm">Website Content</FormLabel>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 p-0"
                      onClick={() => setShowWebsiteContent(!showWebsiteContent)}
                      disabled={isGenerating || isSubmitting || isSaving}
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
                    disabled={isGenerating || isSubmitting || isSaving}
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
                            value={field.value || ""}
                            disabled={isGenerating || isSubmitting || isSaving}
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
                <h3 className="text-base font-medium">Business Information</h3>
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
                          value={field.value || ""}
                          disabled={isGenerating || isSubmitting || isSaving}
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
                          value={field.value || ""}
                          disabled={isGenerating || isSubmitting || isSaving}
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
                <h3 className="text-base font-medium">Contact Information</h3>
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
                          value={field.value || ""}
                          disabled={isGenerating || isSubmitting || isSaving}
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
                          value={field.value || ""}
                          disabled={isGenerating || isSubmitting || isSaving}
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
                <h3 className="text-base font-medium">AI Behavior</h3>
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
                        disabled={isGenerating || isSubmitting || isSaving}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select tone of voice" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {toneOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground mt-1">
                        {
                          toneOptions.find(
                            (option) => option.value === field.value
                          )?.description
                        }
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
                        disabled={isGenerating || isSubmitting || isSaving}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select response length" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {responseOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground mt-1">
                        {
                          responseOptions.find(
                            (option) => option.value === field.value
                          )?.description
                        }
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
                          value={field.value || ""}
                          disabled={isGenerating || isSubmitting || isSaving}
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
                <h3 className="text-base font-medium">Legal Information</h3>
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
                          value={field.value || ""}
                          disabled={isGenerating || isSubmitting || isSaving}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground mt-1">
                        This text will appear at the bottom of the chat
                        interface.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </div>
        </Form>

        {/* Add Link Dialog for website content extraction */}
        <AddKnowledgeItemDialog
          open={showAddLinkDialog}
          onOpenChange={setShowAddLinkDialog}
          itemType="links"
          onSuccess={handleAddLinkSuccess}
          agentId={null} // Organization-level knowledge item
          initialLinkValues={{
            title: "Our website",
            url: websiteUrl || "",
            description:
              "Content from our organization website to train AI agents",
          }}
        />

        <Dialog
          open={showUpdateAgentUrlsModal}
          onOpenChange={setShowUpdateAgentUrlsModal}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update All Agent URLs & Widget Codes?</DialogTitle>
              <DialogDescription>
                <span className="text-red-600 font-semibold">Important:</span>{" "}
                This will update all your agent links and widget codes. Your
                existing links and widgets will stop working, so you'll need to
                update them everywhere they're used.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="secondary"
                onClick={() => setShowUpdateAgentUrlsModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  onSubmit(form.getValues(), true);
                  setShowUpdateAgentUrlsModal(false);
                }}
              >
                Confirm
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SettingsLayout>
  );
};

export default GeneralSetupPage;
