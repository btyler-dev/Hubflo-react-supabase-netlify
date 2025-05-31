import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { KnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { ExternalLink, Calendar, FileText } from "lucide-react";

interface EditLinkFormProps {
    item: KnowledgeItem;
    onSuccess: (item?: KnowledgeItem) => void;
}

const EditLinkForm = ({ item, onSuccess }: EditLinkFormProps) => {
    const { toast } = useToast();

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
        <div className="space-y-6 max-h-[70vh] overflow-y-auto">
            {/* Link Information - Read Only */}
            <Card className="border-muted">
                <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                        <FileText className="h-5 w-5 text-primary" />
                        Link Information
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Title - Read Only */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Title</Label>
                        <div className="p-3 bg-muted/50 rounded-lg border">
                            <span className="text-sm font-medium">{item.title}</span>
                        </div>
                    </div>

                    {/* Description - Read Only */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Description</Label>
                        <div className="p-3 bg-muted/50 rounded-lg border min-h-[60px] flex items-start">
                            <span className="text-sm text-muted-foreground">
                                {item.description || "No description provided"}
                            </span>
                        </div>
                    </div>

                    {/* URL - Read Only */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">URL</Label>
                        <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border">
                            <span className="text-sm text-muted-foreground flex-1 truncate font-mono">
                                {item.url}
                            </span>
                            <Button variant="ghost" size="sm" className="shrink-0" asChild>
                                <a href={item.url || "#"} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="h-4 w-4" />
                                </a>
                            </Button>
                        </div>
                    </div>

                    {/* Last Crawled */}
                    <div className="space-y-2">
                        <Label className="flex items-center gap-2 text-sm font-medium text-foreground">
                            <Calendar className="h-4 w-4" />
                            Last Crawled
                        </Label>
                        <div className="p-3 bg-muted/50 rounded-lg border">
                            <span className="text-sm font-medium">
                                {formatDate(item.updated_at)}
                            </span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Content Preview */}
            <Card className="border-muted">
                <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Content Preview</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <div className="p-4 bg-muted/30 rounded-lg border-l-4 border-primary/30">
                            <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                                {getContentPreview(item.content)}
                            </div>
                        </div>
                        {item.content && item.content.length > 300 && (
                            <p className="text-xs text-muted-foreground">
                                Showing first 300 characters of {item.content.length.toLocaleString()} total characters.
                            </p>
                        )}
                        {!item.content && (
                            <p className="text-xs text-muted-foreground italic">
                                This link has not been crawled yet or the crawl failed.
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Close/Done Button */}
            <div className="flex justify-end pt-2 border-t">
                <Button onClick={() => onSuccess()} variant="outline" className="min-w-[100px]">
                    Done
                </Button>
            </div>
        </div>
    );
};

export default EditLinkForm; 