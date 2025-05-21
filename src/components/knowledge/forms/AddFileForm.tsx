import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useCreateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { FileUp, AlertCircle, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import fileService, { KnowledgeItem } from "@/services/fileService";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { checkPlanLimits } from "@/lib/planLimits";

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

const fileSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  file: z
    .any()
    .refine((file) => file instanceof File, "Please select a file")
    .refine((file) => file.size <= MAX_FILE_SIZE, "File size must be less than 20MB")
    .refine(
      (file) => file.type === "application/pdf",
      "Only PDF files are accepted"
    ),
});

interface AddFileFormProps {
  onSuccess: (item?: KnowledgeItem) => void;
}

const AddFileForm = ({ onSuccess }: AddFileFormProps) => {
  const { organization } = useAuth();
  const { createItem, isLoading: isCreatingItem } = useCreateKnowledgeItem();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [aiProcessingFailed, setAiProcessingFailed] = useState(false);
  const [savedItemData, setSavedItemData] = useState<{
    id: string;
    filePath: string;
    file: File;
    title: string;
    description: string | null;
  } | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  // Get the organization ID
  const orgId = organization?.id;

  const form = useForm<z.infer<typeof fileSchema>>({
    resolver: zodResolver(fileSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Clear any previous validation errors
    form.clearErrors("file");

    // Validate file type
    if (file.type !== "application/pdf") {
      form.setError("file", {
        type: "validate",
        message: "Only PDF files are accepted"
      });
      e.target.value = "";
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      form.setError("file", {
        type: "validate",
        message: "File size must be less than 20MB"
      });
      e.target.value = "";
      return;
    }

    // Reset AI processing error state when a new file is selected
    setAiProcessingFailed(false);
    setSavedItemData(null);

    form.setValue("file", file);
    setFileName(file.name);

    // Auto-fill title with file name (without extension) if title is empty
    if (!form.getValues("title")) {
      const nameWithoutExtension = file.name.split(".").slice(0, -1).join(".");
      form.setValue("title", nameWithoutExtension || file.name);
    }
  };

  const processFileForAI = async (file: File, itemId: string, filePath: string, title: string, description: string | null) => {
    if (!orgId) return false;

    try {
      setIsRetrying(true);

      // 1. Prepare metadata (only used for client-side logging)
      const metadata = {
        title: title || file.name,
        description: description || '',
        organization_id: orgId,
        item_id: itemId,
      };

      // 2. Upload file to OpenAI
      const uploadResult = await fileService.uploadFile(file, metadata);

      if (!uploadResult.success) {
        console.error("Failed to upload file to OpenAI:", uploadResult.error);
        throw new Error(uploadResult.error as string);
      }

      // 3. Get or create vector store for this organization
      const vectorStoreResult = await fileService.getOrCreateVectorStore('knowledge', orgId);

      if (!vectorStoreResult.success) {
        console.error("Failed to get/create vector store:", vectorStoreResult.error);
        throw new Error(vectorStoreResult.error as string);
      }

      // 4. Attach file to vector store
      const attachResult = await fileService.attachFileToVectorStore(
        vectorStoreResult.data.id,
        uploadResult.data.id
      );

      if (!attachResult.success) {
        console.error("Failed to attach file to vector store:", attachResult.error);
        throw new Error(attachResult.error as string);
      }

      console.log("File successfully added to vector store");

      // Clear error state and saved item data
      setAiProcessingFailed(false);
      setSavedItemData(null);

      toast({
        title: "AI processing successful",
        description: "Your file is now searchable by AI agents.",
      });

      return true;
    } catch (error) {
      console.error("Error processing file for AI:", error);
      setAiProcessingFailed(true);
      toast({
        variant: "destructive",
        title: "AI processing failed",
        description: error instanceof Error ? error.message : "Failed to make file searchable by AI",
      });
      return false;
    } finally {
      setIsRetrying(false);
    }
  };

  const handleRetry = async () => {
    if (!savedItemData || !orgId) return;

    await processFileForAI(
      savedItemData.file,
      savedItemData.id,
      savedItemData.filePath,
      savedItemData.title,
      savedItemData.description
    );
  };

  const onSubmit = async (values: z.infer<typeof fileSchema>) => {
    if (!orgId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No organization found",
      });
      return;
    }

    setIsUploading(true);
    setAiProcessingFailed(false);
    setSavedItemData(null);

    try {
      let limitError = await checkPlanLimits(orgId, "files");
      if (limitError) {
        toast({
          variant: "destructive",
          title: "Plan Limit Reached",
          description: limitError.message,
        });
        setIsUploading(false);
        return;
      }

      const file = values.file as File;
      const fileExt = file.name.split(".").pop();
      const filePath = `${orgId}/${Date.now()}_${file.name}`;

      // Upload file to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("knowledge_files")
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      // Increment files_count and storage_usage_mb for the organization
      if (orgId) {
        try {
          const { data: orgData, error: orgError } = await supabase
            .from('organizations')
            .select('files_count, storage_usage_mb')
            .eq('id', orgId)
            .single();
          if (!orgError && orgData) {
            const currentFiles = orgData.files_count || 0;
            const currentStorage = orgData.storage_usage_mb || 0;
            // Increment storage_usage_mb by the actual file size in MB (fixed to 2 decimal places)
            const fileSizeMB = parseFloat((file.size / 1024 / 1024).toFixed(2));
            limitError = await checkPlanLimits(orgId, "storage", fileSizeMB);
            if (limitError) {
              toast({
                variant: "destructive",
                title: "Plan Limit Reached",
                description: limitError.message,
              });
              setIsUploading(false);
              return;
            }
            await supabase
              .from('organizations')
              .update({
                files_count: currentFiles + 1,
                storage_usage_mb: currentStorage + fileSizeMB
              })
              .eq('id', orgId);
            console.log('[KNOWLEDGE] Incremented files_count by 1 and storage_usage_mb by', fileSizeMB, 'for organization:', orgId);
          }
        } catch (err) {
          console.error('Failed to increment files_count or storage_usage_mb:', err);
        }
      }

      // Create knowledge item record
      const result = await createItem({
        title: values.title || file.name,
        description: values.description || null,
        type: "file",
        file_path: filePath,
        file_name: file.name,
        file_type: fileExt || file.type,
        file_size: file.size,
      });

      if (result) {
        // Create KnowledgeItem object to pass back to parent
        const item: KnowledgeItem = {
          id: result.id,
          title: values.title || file.name,
          type: "file",
          file_path: filePath,
          file_name: file.name,
          file_type: fileExt || file.type,
          file_size: file.size,
          organization_id: orgId,
          ai_processed: false,
        };

        // File was successfully uploaded to Supabase Storage
        // Save item data for potential retry
        setSavedItemData({
          id: result.id,
          filePath,
          file,
          title: values.title || file.name,
          description: values.description || null
        });

        // Try to add file to OpenAI vector store for AI search
        const aiSuccess = await processFileForAI(
          file,
          result.id,
          filePath,
          values.title || file.name,
          values.description || null
        );

        if (aiSuccess) {
          item.ai_processed = true;
        }

        // Reset form on success
        form.reset();
        setFileName("");
        onSuccess(item);

        // Show appropriate toast message based on AI integration success
        if (aiSuccess) {
          toast({
            title: "File uploaded successfully",
            description: "Your file has been added to the knowledge base and is searchable by AI agents.",
          });
        } else {
          toast({
            title: "File partially uploaded",
            description: "Your file has been added to the knowledge base but couldn't be processed for AI search. You can retry later.",
          });
        }
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      toast({
        variant: "destructive",
        title: "Error uploading file",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const isLoading = isCreatingItem || isUploading || isRetrying;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {aiProcessingFailed && savedItemData && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>AI Processing Failed</AlertTitle>
            <AlertDescription>
              Your file was uploaded but couldn't be processed for AI search. This means our AI agents won't be able to search its contents.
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
              <FormLabel>Title (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="Enter a title for this file" {...field} />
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
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter a description of this file"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="file"
          render={() => (
            <FormItem>
              <FormLabel>File (PDF Only)</FormLabel>
              <FormControl>
                <div className="flex items-center space-x-2">
                  <Input
                    type="file"
                    accept="application/pdf"
                    className="flex-1"
                    onChange={handleFileChange}
                    disabled={isLoading || !orgId}
                  />
                </div>
              </FormControl>
              {fileName && (
                <div className="text-sm text-muted-foreground">
                  Selected: {fileName}
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={isLoading || !orgId}>
            {isLoading ? (
              <>
                <FileUp className="mr-2 h-4 w-4 animate-bounce" />
                {isRetrying
                  ? "Processing..."
                  : isUploading
                    ? "Uploading..."
                    : "Uploading..."}
              </>
            ) : (
              <>
                <FileUp className="mr-2 h-4 w-4" />
                Upload File
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default AddFileForm;
