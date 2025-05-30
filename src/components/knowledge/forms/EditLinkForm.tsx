import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { useToast } from "@/hooks/use-toast";
import { KnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { ExternalLink } from "lucide-react";

const linkSchema = z.object({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
});

interface EditLinkFormProps {
    item: KnowledgeItem;
    onSuccess: (item?: KnowledgeItem) => void;
}

const EditLinkForm = ({ item, onSuccess }: EditLinkFormProps) => {
    const { updateItem, isLoading } = useUpdateKnowledgeItem();
    const { toast } = useToast();

    const form = useForm<z.infer<typeof linkSchema>>({
        resolver: zodResolver(linkSchema),
        defaultValues: {
            title: item.title || "",
            description: item.description || "",
        },
    });

    const onSubmit = async (values: z.infer<typeof linkSchema>) => {
        // Update the knowledge item in the database
        const result = await updateItem({
            id: item.id,
            title: values.title,
            description: values.description,
        });

        if (result) {
            // Create updated KnowledgeItem object to pass back to parent
            const updatedItem: KnowledgeItem = {
                ...item,
                title: values.title,
                description: values.description,
                updated_at: new Date().toISOString(),
            };

            toast({
                title: "Link updated",
                description: "Your link has been updated successfully.",
            });

            onSuccess(updatedItem);
        }
    };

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
                                <Input placeholder="Enter a title for this link" {...field} />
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
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                                <Textarea
                                    placeholder="Enter a description for this link (optional)"
                                    className="min-h-[100px]"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {/* Display URL as read-only */}
                <div className="space-y-2">
                    <FormLabel>URL</FormLabel>
                    <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                        <span className="text-sm text-muted-foreground flex-1 truncate">
                            {item.url}
                        </span>
                        <Button variant="ghost" size="sm" asChild>
                            <a href={item.url || "#"} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-4 w-4" />
                            </a>
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        URL cannot be changed. Create a new link if you need a different URL.
                    </p>
                </div>

                <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? (
                            <>
                                <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                Updating...
                            </>
                        ) : (
                            "Update Link"
                        )}
                    </Button>
                </div>
            </form>
        </Form>
    );
};

export default EditLinkForm; 