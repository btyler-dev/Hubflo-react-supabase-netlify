import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, RefreshCw } from "lucide-react";
import fileService, { KnowledgeItem } from "@/services/fileService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";

const snippetSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Content is required"),
  makeSearchable: z.boolean().default(true),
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
      makeSearchable: true,
    },
  });

  const processSnippetForAI = async (title: string, content: string, itemId: string) => {
    if (!orgId) return false;

    try {
      setIsRetrying(true);

      // 1. Create a filename for the snippet
      const filename = `snippet_${itemId}_${Date.now()}.txt`;

      // 2. Prepare metadata (for logging purposes)
      const metadata = {
        title: title,
        organization_id: orgId,
        item_id: itemId,
        type: "snippet",
      };

      // 3. Upload text content as a file to OpenAI
      const uploadResult = await fileService.uploadTextContent(
        content,
        filename,
        metadata
      );

      if (!uploadResult.success) {
        console.error("Failed to upload snippet to OpenAI:", uploadResult.error);
        throw new Error(uploadResult.error as string);
      }

      // 4. Get or create vector store for this organization
      const vectorStoreResult = await fileService.getOrCreateVectorStore(
        "knowledge",
        orgId
      );

      if (!vectorStoreResult.success) {
        console.error("Failed to get/create vector store:", vectorStoreResult.error);
        throw new Error(vectorStoreResult.error as string);
      }

      // 5. Attach snippet file to vector store
      const attachResult = await fileService.attachFileToVectorStore(
        vectorStoreResult.data.id,
        uploadResult.data.id
      );

      if (!attachResult.success) {
        console.error("Failed to attach snippet to vector store:", attachResult.error);
        throw new Error(attachResult.error as string);
      }

      console.log("Snippet successfully added to vector store");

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
        title: "AI processing failed",
        description: error instanceof Error ? error.message : "Failed to make snippet searchable by AI",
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

      // If AI searchability is enabled, process the snippet for AI search
      if (values.makeSearchable && orgId) {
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
                  placeholder="Enter the content of your snippet"
                  className="min-h-[200px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="makeSearchable"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
              <div className="space-y-0.5">
                <FormLabel>Make searchable by AI</FormLabel>
                <FormDescription className="text-xs text-muted-foreground">
                  Enable AI agents to search and retrieve this snippet when answering questions
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={!orgId}
                />
              </FormControl>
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
