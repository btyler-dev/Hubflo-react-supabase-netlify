import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, RefreshCw } from "lucide-react";
import fileService, { KnowledgeItem } from "@/services/fileService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const snippetSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Content is required"),
});

interface AddSnippetFormProps {
  onSuccess: (item?: KnowledgeItem) => void;
}

const AddSnippetForm = ({ onSuccess }: AddSnippetFormProps) => {
  const { createItem, isLoading: isCreatingItem } = useCreateKnowledgeItem();
  const { organization, currentOrganization } = useAuth();
  const { toast } = useToast();
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiProcessingFailed, setAiProcessingFailed] = useState(false);
  const [savedItemData, setSavedItemData] = useState<{
    id: string;
    title: string;
    content: string;
  } | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  // Get the organization ID from either organization or currentOrganization
  const orgId = organization?.id || currentOrganization?.id;

  const form = useForm<z.infer<typeof snippetSchema>>({
    resolver: zodResolver(snippetSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  const processSnippetForAI = async (title: string, content: string, itemId: string) => {
    if (!orgId) return false;

    try {
      setIsRetrying(true);

      // Use the unified knowledge processing system
      const result = await fileService.processKnowledgeItem(itemId, orgId);

      if (!result.success) {
        console.error("Failed to process knowledge item:", result.error);
        throw new Error(result.error);
      }

      console.log(`Successfully processed knowledge item ${itemId} for AI`);

      // Clear error state and saved item data
      setAiProcessingFailed(false);
      setSavedItemData(null);

      toast({
        title: "AI processing successful",
        description: "Your snippet is now searchable by AI agents.",
      });

      return true;
    } catch (error) {
      console.error("Error processing snippet for AI:", error);
      setAiProcessingFailed(true);

      toast({
        variant: "destructive",
        title: "Error processing for AI",
        description:
          "Your snippet was saved, but could not be made searchable by AI. You can retry later.",
      });

      return false;
    } finally {
      setIsRetrying(false);
    }
  };

  const handleRetry = async () => {
    if (!savedItemData || !orgId) return;

    await processSnippetForAI(
      savedItemData.title,
      savedItemData.content,
      savedItemData.id
    );
  };

  const onSubmit = async (values: z.infer<typeof snippetSchema>) => {
    // First, create the knowledge item in the database
    const result = await createItem({
      title: values.title,
      description: values.description,
      content: values.description,
      type: "snippet",
    });

    if (result) {
      // Create KnowledgeItem object to pass back to parent
      const item: KnowledgeItem = {
        id: result.id,
        title: values.title,
        type: "snippet",
        content: values.description,
        organization_id: orgId || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ai_processed: false,
      };

      // Store data for possible retry
      setSavedItemData({
        id: result.id,
        title: values.title,
        content: values.description,
      });

      // Always process for AI searchability (default enabled)
      if (orgId) {
        setIsAiProcessing(true);

        try {
          const success = await processSnippetForAI(values.title, values.description, result.id);

          // Update the ai_processed status
          if (success) {
            item.ai_processed = true;

            toast({
              title: "Snippet created and indexed",
              description: "Your snippet has been created and made searchable by AI agents.",
            });
          } else {
            toast({
              title: "Snippet created",
              description: "Your snippet was saved but couldn't be indexed for AI search. You can retry later.",
            });
          }
        } catch (error) {
          console.error("Error processing snippet for AI:", error);
          setAiProcessingFailed(true);
          toast({
            title: "Snippet created",
            description: "Your snippet was saved but couldn't be indexed for AI search. You can retry later.",
          });
        } finally {
          setIsAiProcessing(false);
        }
      } else {
        toast({
          title: "Snippet created",
          description: "Your snippet has been created successfully.",
        });
      }

      form.reset();
      onSuccess(item);
    }
  };

  const isLoading = isCreatingItem || isAiProcessing;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {aiProcessingFailed && savedItemData && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>AI Processing Failed</AlertTitle>
            <AlertDescription>
              Your snippet was saved but couldn't be processed for AI search. This means our AI agents won't be able to search its contents.
              <div className="mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  disabled={isRetrying || !orgId}
                  className="mt-2"
                >
                  {isRetrying ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Retrying...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Retry AI Processing
                    </>
                  )}
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter a title for this snippet" {...field} />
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
              <FormLabel>Content</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter the content for this snippet"
                  className="min-h-[200px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {isAiProcessing ? "Processing..." : "Creating..."}
              </>
            ) : (
              "Create Snippet"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default AddSnippetForm;
