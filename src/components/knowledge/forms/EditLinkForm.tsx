import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUpdateKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { useToast } from "@/hooks/use-toast";
import { KnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { ExternalLink, Calendar, FileText } from "lucide-react";

// Remove schema validation since we're not editing these fields anymore
const linkSchema = z.object({
    // No editable fields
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
        defaultValues: {},
    });

    // Format the last crawled date
    const formatDate = (dateString: string | null) => {
        if (!dateString) return "Never";
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long", 
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // Truncate content for preview
    const getContentPreview = (content: string | null) => {
        if (!content) return "No content available";
        const maxLength = 300;
        if (content.length <= maxLength) return content;
        return content.substring(0, maxLength) + "...";
    };

    return (
        <div className="space-y-6">
            {/* Link Information - Read Only */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <FileText className="h-5 w-5" />
                        Link Information
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Title - Read Only */}
                    <div className="space-y-2">
                        <FormLabel>Title</FormLabel>
                        <div className="p-3 bg-muted/50 rounded-md">
                            <span className="text-sm">{item.title}</span>
                        </div>
                    </div>

                    {/* Description - Read Only */}
                    <div className="space-y-2">
                        <FormLabel>Description</FormLabel>
                        <div className="p-3 bg-muted/50 rounded-md min-h-[60px]">
                            <span className="text-sm text-muted-foreground">
                                {item.description || "No description provided"}
                            </span>
                        </div>
                    </div>

                    {/* URL - Read Only */}
                    <div className="space-y-2">
                        <FormLabel>URL</FormLabel>
                        <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-md">
                            <span className="text-sm text-muted-foreground flex-1 truncate">
                                {item.url}
                            </span>
                            <Button variant="ghost" size="sm" asChild>
                                <a href={item.url || "#"} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="h-4 w-4" />
                                </a>
                            </Button>
                        </div>
                    </div>

                    {/* Last Crawled */}
                    <div className="space-y-2">
                        <FormLabel className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Last Crawled
                        </FormLabel>
                        <div className="p-3 bg-muted/50 rounded-md">
                            <span className="text-sm">
                                {formatDate(item.updated_at)}
                            </span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Content Preview */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Content Preview</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <div className="p-4 bg-muted/30 rounded-md border-l-4 border-primary/20">
                            <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                                {getContentPreview(item.content)}
                            </div>
                        </div>
                        {item.content && item.content.length > 300 && (
                            <p className="text-xs text-muted-foreground">
                                Showing first 300 characters of {item.content.length} total characters.
                            </p>
                        )}
                        {!item.content && (
                            <p className="text-xs text-muted-foreground">
                                This link has not been crawled yet or the crawl failed.
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Close/Done Button */}
            <div className="flex justify-end pt-4">
                <Button onClick={() => onSuccess()} variant="outline">
                    Done
                </Button>
            </div>
        </div>
    );
};

export default EditLinkForm; 