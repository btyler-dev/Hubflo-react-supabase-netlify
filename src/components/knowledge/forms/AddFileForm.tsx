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
import { FileUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import fileService from "@/services/fileService";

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
  onSuccess: () => void;
}

const AddFileForm = ({ onSuccess }: AddFileFormProps) => {
  const { organization } = useAuth();
  const { createItem, isLoading: isCreatingItem } = useCreateKnowledgeItem();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [fileName, setFileName] = useState("");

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

    form.setValue("file", file);
    setFileName(file.name);

    // Auto-fill title with file name (without extension) if title is empty
    if (!form.getValues("title")) {
      const nameWithoutExtension = file.name.split(".").slice(0, -1).join(".");
      form.setValue("title", nameWithoutExtension || file.name);
    }
  };

  const onSubmit = async (values: z.infer<typeof fileSchema>) => {
    if (!organization?.id) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No organization found",
      });
      return;
    }

    setIsUploading(true);

    try {
      const file = values.file as File;
      const fileExt = file.name.split(".").pop();
      const filePath = `${organization.id}/${Date.now()}_${file.name}`;

      // Upload file to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("knowledge_files")
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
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
        // Add file to OpenAI vector store
        try {
          // 1. Upload file to OpenAI
          const metadata = {
            title: values.title || file.name,
            description: values.description || '',
            organization_id: organization.id,
          };

          const uploadResult = await fileService.uploadFile(file, metadata);

          if (!uploadResult.success) {
            console.error("Failed to upload file to OpenAI:", uploadResult.error);
            throw new Error(uploadResult.error as string);
          }

          // 2. Get or create vector store for this organization
          const vectorStoreResult = await fileService.getOrCreateVectorStore('knowledge', organization.id);

          if (!vectorStoreResult.success) {
            console.error("Failed to get/create vector store:", vectorStoreResult.error);
            throw new Error(vectorStoreResult.error as string);
          }

          // 3. Attach file to vector store
          const attachResult = await fileService.attachFileToVectorStore(
            vectorStoreResult.data.id,
            uploadResult.data.id
          );

          if (!attachResult.success) {
            console.error("Failed to attach file to vector store:", attachResult.error);
            throw new Error(attachResult.error as string);
          }

          console.log("File successfully added to vector store");

          toast({
            title: "File uploaded",
            description: "Your file has been added to the knowledge base and AI context",
          });
        } catch (ragError) {
          // Log the error but don't fail the main upload
          console.error("Error adding file to AI context:", ragError);
          toast({
            title: "File uploaded",
            description: "File was saved but there was an issue adding it to AI context. Your admin can try again later.",
          });
        }

        form.reset();
        setFileName("");
        onSuccess();
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: error.message || "Failed to upload file",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const isLoading = isUploading || isCreatingItem;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="border-2 border-dashed rounded-md p-6 text-center cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => document.getElementById("file-upload")?.click()}>
          <FileUp className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            {fileName
              ? `Selected file: ${fileName}`
              : "Click to select a PDF file or drag and drop here"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Max file size: 20MB, PDF files only
          </p>
          <Input
            id="file-upload"
            type="file"
            className="hidden"
            onChange={handleFileChange}
            accept="application/pdf"
          />
          {form.formState.errors.file && (
            <p className="text-sm text-destructive mt-2">
              {form.formState.errors.file.message}
            </p>
          )}
        </div>

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title (optional)</FormLabel>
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
              <FormLabel>Description (optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter a description for this file"
                  className="resize-none h-24"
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
                {isUploading ? "Uploading..." : "Creating..."}
              </>
            ) : (
              "Upload File"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default AddFileForm;
