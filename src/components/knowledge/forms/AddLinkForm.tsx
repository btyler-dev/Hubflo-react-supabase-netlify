import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import fileService from "@/services/fileService";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, RefreshCw, CheckCircle2, Globe } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const linkSchema = z.object({
  title: z.string().min(1, "Title is required"),
  url: z.string().url("Please enter a valid URL").min(1, "URL is required"),
  description: z.string().optional(),
});

interface AddLinkFormProps {
  onSuccess: () => void;
  agentId?: string | null;
}

type CrawlStage = 'INITIATING' | 'CRAWLING' | 'PROCESSING' | 'FINALIZING' | 'COMPLETED' | null;

const stageMessages: Record<Exclude<CrawlStage, null>, { message: string; progress: number }> = {
  'INITIATING': { message: '🔍 Analyzing website...', progress: 25 },
  'CRAWLING': { message: '📄 Extracting content...', progress: 50 },
  'PROCESSING': { message: '🧠 Preparing for AI search...', progress: 75 },
  'FINALIZING': { message: '✅ Finalizing...', progress: 90 },
  'COMPLETED': { message: '✅ Complete!', progress: 100 }
};

const AddLinkForm = ({ onSuccess, agentId }: AddLinkFormProps) => {
  const { createItem, isLoading } = useCreateKnowledgeItem();
  const { organization } = useAuth();
  const [isCrawling, setIsCrawling] = useState(false);
  const [crawlStage, setCrawlStage] = useState<CrawlStage>(null);
  const [crawlError, setCrawlError] = useState<string | null>(null);
  const [savedItemData, setSavedItemData] = useState<{
    id: string;
    url: string;
    title: string;
    description: string | null;
  } | null>(null);

  const form = useForm<z.infer<typeof linkSchema>>({
    resolver: zodResolver(linkSchema),
    defaultValues: {
      title: "",
      url: "",
      description: "",
    },
  });

  const processLinkForAI = async (linkData: typeof savedItemData) => {
    if (!linkData) return;

    // Check for organization context and provide clear feedback
    if (!organization?.id) {
      setCrawlError("Organization context is required to process links. Please ensure you're logged in to an organization account.");
      return;
    }

    setIsCrawling(true);
    setCrawlError(null);
    setCrawlStage('INITIATING');

    try {
      // Call the fileService to process the link with progress tracking
      const result = await fileService.processLinkForAI(
        linkData.url,
        linkData.id,
        linkData.title,
        linkData.description,
        organization.id,
        agentId, // Pass the agentId for agent-specific processing
        (stage) => {
          // Update crawl stage based on progress callback
          setCrawlStage(stage);
        }
      );

      if (result.success && result.uploadResult) {
        // Update the database with AI processing status
        const { error: updateError } = await supabase
          .from("knowledge_items")
          .update({
            ai_processed: true,
            ai_file_id: result.uploadResult.id,
            updated_at: new Date().toISOString(),
          })
          .eq("id", linkData.id);

        if (updateError) {
          console.error("Failed to update AI processing status:", updateError);
        }

        // Success - clear form and close modal after showing completion
        setTimeout(() => {
          form.reset();
          setSavedItemData(null);
          setCrawlStage(null);
          onSuccess();
        }, 1000);
      } else {
        throw new Error(result.error || "Failed to process link content");
      }
    } catch (error) {
      console.error("Error processing link for AI:", error);
      setCrawlError(error instanceof Error ? error.message : "Failed to crawl website");
    } finally {
      setIsCrawling(false);
    }
  };

  const onSubmit = async (values: z.infer<typeof linkSchema>) => {
    // First, save the link to the database with agent_id if provided
    const result = await createItem({
      title: values.title,
      url: values.url,
      description: values.description || null,
      type: "link",
      agent_id: agentId || undefined, // Include agent_id if provided
    });

    if (result) {
      // Store the saved item data for potential retry
      const itemData = {
        id: result.id,
        url: values.url,
        title: values.title,
        description: values.description || null,
      };
      setSavedItemData(itemData);

      // Automatically start crawling the link
      await processLinkForAI(itemData);
    }
  };

  const handleRetry = () => {
    if (savedItemData) {
      processLinkForAI(savedItemData);
    }
  };

  const currentStage = crawlStage && crawlStage !== 'COMPLETED' ? stageMessages[crawlStage] : null;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter a title for this link" {...field} disabled={isLoading || isCrawling} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com" {...field} disabled={isLoading || isCrawling} />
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
              <FormLabel>Description (optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter a description for this link"
                  className="resize-none h-24"
                  {...field}
                  value={field.value || ""}
                  disabled={isLoading || isCrawling}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Crawling Progress */}
        {isCrawling && currentStage && (
          <div className="space-y-3 rounded-lg border p-4 bg-muted/50">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 animate-pulse text-primary" />
              <span className="text-sm font-medium">{currentStage.message}</span>
            </div>
            <Progress value={currentStage.progress} className="h-2" />
            <p className="text-xs text-muted-foreground">
              This usually takes 30-90 seconds depending on the website size
            </p>
          </div>
        )}

        {/* Success Message */}
        {crawlStage === 'COMPLETED' && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-800">Success!</AlertTitle>
            <AlertDescription className="text-green-700">
              Website content has been crawled and indexed for AI search.
            </AlertDescription>
          </Alert>
        )}

        {/* Error Message */}
        {crawlError && !isCrawling && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Failed to crawl website</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>{crawlError}</p>
              {savedItemData && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  className="mt-2"
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Retry Crawl
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={isLoading || isCrawling}>
            {isLoading ? (
              <>
                <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Creating...
              </>
            ) : isCrawling ? (
              <>
                <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Processing...
              </>
            ) : (
              "Add Link"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default AddLinkForm;
