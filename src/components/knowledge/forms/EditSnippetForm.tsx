import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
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

interface EditSnippetFormProps {
    item: KnowledgeItem;
    onSuccess: (item?: KnowledgeItem) => void;
}

const EditSnippetForm = ({ item, onSuccess }: EditSnippetFormProps) => {
    const { updateItem, isLoading: isUpdatingItem } = useUpdateKnowledgeItem();
    const { organization, currentOrganization } = useAuth();
    const { toast } = useToast();
    const [isAiProcessing, setIsAiProcessing] = useState(false);
    const [aiProcessingFailed, setAiProcessingFailed] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);

    // Get the organization ID from either organization or currentOrganization
    const orgId = organization?.id || currentOrganization?.id;

    const form = useForm<z.infer<typeof snippetSchema>>({
        resolver: zodResolver(snippetSchema),
        defaultValues: {
            title: item.title || "",
            description: item.content || item.description || "",
            makeSearchable: true,
        },
    });

    const processSnippetForAI = async () => {
        if (!orgId) return false;

        try {
            setIsRetrying(true);

            // Instead of processing just this snippet, update all snippets for the organization
            // This will create a consolidated JSON file with all snippets
            const result = await fileService.updateOrganizationSnippets(orgId, true);

            if (!result.success) {
                console.error("Failed to process organization snippets:", result.error);
                throw new Error(result.error);
            }

            console.log(`Successfully processed ${result.data?.snippetCount} snippets for organization`);

            // Clear error state
            setAiProcessingFailed(false);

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
        if (!orgId) return;
        await processSnippetForAI();
    };

    const onSubmit = async (values: z.infer<typeof snippetSchema>) => {
        // Update the knowledge item in the database
        const result = await updateItem({
            id: item.id,
            title: values.title,
            description: values.description,
            content: values.description,
        });

        if (result) {
            // Create updated KnowledgeItem object to pass back to parent
            const updatedItem: KnowledgeItem = {
                ...item,
                title: values.title,
                description: values.description,
                content: values.description,
                updated_at: new Date().toISOString(),
            };

            // If AI searchability is enabled, process the snippet for AI search
            if (values.makeSearchable && orgId) {
                setIsAiProcessing(true);

                try {
                    const success = await processSnippetForAI();

                    // Update the ai_processed status
                    if (success) {
                        updatedItem.ai_processed = true;

                        toast({
                            title: "Snippet updated and indexed",
                            description: "Your snippet has been updated and made searchable by AI agents.",
                        });
                    } else {
                        toast({
                            title: "Snippet updated",
                            description: "Your snippet was updated but couldn't be indexed for AI search. You can retry later.",
                        });
                    }
                } catch (error) {
                    console.error("Error processing snippet for AI:", error);
                    setAiProcessingFailed(true);
                    toast({
                        title: "Snippet updated",
                        description: "Your snippet was updated but couldn't be indexed for AI search. You can retry later.",
                    });
                } finally {
                    setIsAiProcessing(false);
                }
            } else {
                toast({
                    title: "Snippet updated",
                    description: "Your snippet has been updated successfully.",
                });
            }

            onSuccess(updatedItem);
        }
    };

    const isLoading = isUpdatingItem || isAiProcessing;

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {aiProcessingFailed && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>AI Processing Failed</AlertTitle>
                        <AlertDescription>
                            Your snippet was updated but couldn't be processed for AI search. This means our AI agents won't be able to search its contents.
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
                                {isAiProcessing ? "Processing..." : "Updating..."}
                            </>
                        ) : (
                            "Update Snippet"
                        )}
                    </Button>
                </div>
            </form>
        </Form>
    );
};

export default EditSnippetForm; 