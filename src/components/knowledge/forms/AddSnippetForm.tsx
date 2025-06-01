import { useState, useRef } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, RefreshCw, FileText, Loader2 } from "lucide-react";
import fileService, { KnowledgeItem } from "@/services/fileService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";

// Dynamic import for PDF.js to avoid Vite issues
const loadPdfJs = async () => {
  const pdfjsLib = await import('pdfjs-dist');
  
  // Fix CORS issues with multiple worker source fallbacks
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    // Try multiple CDNs for maximum compatibility
    const workerUrls = [
      `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`,
      `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/legacy/build/pdf.worker.js`,
      `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`
    ];
    
    // Use the first URL as default, can be enhanced with testing logic later
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrls[0];
  }
  
  console.log('PDF.js loaded with version:', pdfjsLib.version);
  console.log('Worker source:', pdfjsLib.GlobalWorkerOptions.workerSrc);
  
  return pdfjsLib;
};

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
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // PDF-only extraction using pdfjs-dist with enhanced error handling
  const extractTextFromPDF = async (file: File): Promise<string> => {
    console.log('Starting PDF extraction for file:', file.name, 'Size:', file.size);
    
    try {
      // Dynamic import to avoid Vite issues
      const pdfjsLib = await loadPdfJs();
      
      const arrayBuffer = await file.arrayBuffer();
      console.log('File converted to ArrayBuffer, size:', arrayBuffer.byteLength);
      
      // Try to load the PDF document with disable worker option as fallback
      const loadingTask = pdfjsLib.getDocument({ 
        data: arrayBuffer,
        verbosity: 0,  // Reduce console noise
        disableWorker: false,  // Try with worker first
        isEvalSupported: false  // Disable eval for security
      });
      
      const pdf = await loadingTask.promise;
      console.log('PDF loaded successfully. Number of pages:', pdf.numPages);
      
      let fullText = '';
      
      // Extract text from each page
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        console.log(`Processing page ${pageNum}/${pdf.numPages}`);
        
        try {
          const page = await pdf.getPage(pageNum);
          const textContent = await page.getTextContent();
          
          console.log(`Page ${pageNum} has ${textContent.items.length} text items`);
          
          // Combine text items with spaces
          const pageText = textContent.items
            .filter((item): item is any => 'str' in item && item.str.trim())
            .map((item: any) => item.str.trim())
            .join(' ');
          
          if (pageText.trim()) {
            fullText += pageText + '\n\n';
            console.log(`Page ${pageNum} extracted ${pageText.length} characters`);
          }
        } catch (pageError) {
          console.warn(`Failed to extract text from page ${pageNum}:`, pageError);
          // Continue with other pages
        }
      }
      
      console.log('Total extracted text length:', fullText.length);
      return fullText.trim();
      
    } catch (error) {
      console.error('PDF extraction failed with detailed error:', error);
      
      // If worker failed due to CORS, try again without worker
      if (error instanceof Error && error.message.includes('worker')) {
        console.log('Worker failed, trying without worker...');
        try {
          return await extractTextFromPDFWithoutWorker(file);
        } catch (fallbackError) {
          console.error('Fallback extraction also failed:', fallbackError);
        }
      }
      
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('Invalid PDF')) {
          throw new Error('The file is not a valid PDF document.');
        } else if (error.message.includes('password')) {
          throw new Error('This PDF is password-protected and cannot be processed.');
        } else if (error.message.includes('worker') || error.message.includes('CORS')) {
          throw new Error('PDF processing temporarily unavailable. Please try again or contact support.');
        } else {
          throw new Error(`PDF processing error: ${error.message}`);
        }
      } else {
        throw new Error('Unknown error occurred while processing the PDF.');
      }
    }
  };

  // Fallback extraction without worker for CORS issues
  const extractTextFromPDFWithoutWorker = async (file: File): Promise<string> => {
    console.log('Attempting PDF extraction without worker...');
    
    const pdfjsLib = await import('pdfjs-dist');
    const arrayBuffer = await file.arrayBuffer();
    
    const loadingTask = pdfjsLib.getDocument({ 
      data: arrayBuffer,
      verbosity: 0,
      disableWorker: true,  // Force disable worker
      isEvalSupported: false
    });
    
    const pdf = await loadingTask.promise;
    console.log('PDF loaded without worker. Number of pages:', pdf.numPages);
    
    let fullText = '';
    
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      const pageText = textContent.items
        .filter((item): item is any => 'str' in item && item.str.trim())
        .map((item: any) => item.str.trim())
        .join(' ');
      
      if (pageText.trim()) {
        fullText += pageText + '\n\n';
      }
    }
    
    return fullText.trim();
  };

  const handleExtractFromFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type - PDF only for now
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast({
        variant: "destructive",
        title: "Unsupported file type",
        description: "Please select a PDF file. Support for other document types coming soon.",
      });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: "Please select a PDF file smaller than 10MB.",
      });
      return;
    }

    setIsExtracting(true);

    try {
      const extractedText = await extractTextFromPDF(file);
      
      if (extractedText.trim()) {
        // Auto-populate title if empty
        if (!form.getValues("title")) {
          const fileName = file.name.replace(/\.[^/.]+$/, "");
          form.setValue("title", fileName);
        }
        
        // Inject extracted text into content field
        form.setValue("description", extractedText);
        
        toast({
          title: "PDF text extracted successfully",
          description: `Extracted ${extractedText.length} characters from ${file.name}. You can now edit the content.`,
        });
      } else {
        toast({
          variant: "destructive",
          title: "No text found",
          description: "The PDF appears to be empty or contains no extractable text (may be image-based).",
        });
      }
    } catch (error) {
      console.error("PDF extraction error:", error);
      toast({
        variant: "destructive",
        title: "Extraction failed",
        description: error instanceof Error ? error.message : "Failed to extract text from PDF.",
      });
    } finally {
      setIsExtracting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf"
          onChange={handleFileSelect}
        />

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
              <div className="flex items-center justify-between">
                <FormLabel>Content</FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExtractFromFile}
                  disabled={isExtracting || isLoading}
                  className="text-xs"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      Extracting...
                    </>
                  ) : (
                    <>
                      <FileText className="h-3 w-3 mr-1" />
                      Extract from PDF
                    </>
                  )}
                </Button>
              </div>
              <FormControl>
                <Textarea
                  placeholder="Enter content or use 'Extract from PDF' to import from a PDF document"
                  className="min-h-[200px]"
                  {...field}
                />
              </FormControl>
              <FormDescription className="text-xs text-muted-foreground">
                Currently supports PDF files only (max 10MB). Support for Word, Excel, and other document types coming soon.
              </FormDescription>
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
