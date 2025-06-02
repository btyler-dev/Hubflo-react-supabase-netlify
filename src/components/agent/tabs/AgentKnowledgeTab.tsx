import { useState } from "react";
import { useKnowledgeItems, useDeleteKnowledgeItem, type KnowledgeItemType } from "@/hooks/knowledge/useKnowledgeItems";
import { EmptyState } from "@/components/ui/empty-state";
import {
    FileText,
    RefreshCw,
    File,
    BookOpen,
    Link as LinkIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AddKnowledgeDropdown from "@/components/knowledge/AddKnowledgeDropdown";
import KnowledgeItemCard from "@/components/knowledge/KnowledgeItemCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AgentKnowledgeTabProps {
    agentId: string;
}

type FilterType = "all" | "links" | "files" | "snippets";

const AgentKnowledgeTab = ({ agentId }: AgentKnowledgeTabProps) => {
    const { items, isLoading, refetch } = useKnowledgeItems(undefined, agentId);
    const { deleteItem } = useDeleteKnowledgeItem();
    const [activeFilter, setActiveFilter] = useState<FilterType>("all");
    const [isRefreshing, setIsRefreshing] = useState(false);
    const { toast } = useToast();

    // Filter items based on the active filter
    const filteredItems = items.filter(item => {
        // Only show items for this agent
        if (item.agent_id !== agentId) return false;
        
        // Apply type filter
        if (activeFilter === "all") return true;
        if (activeFilter === "links") return item.type === "link";
        if (activeFilter === "files") return item.type === "file";
        if (activeFilter === "snippets") return item.type === "snippet";
        return false;
    });

    const handleFilterChange = (value: string) => {
        setActiveFilter(value as FilterType);
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await refetch();
        setTimeout(() => setIsRefreshing(false), 500);
    };

    const handleAddSuccess = () => {
        refetch();
        toast({
            title: "Knowledge added",
            description: "Your knowledge item has been added successfully",
        });
    };

    const handleDelete = async (id: string, type: string, filePath?: string) => {
        const success = await deleteItem(id, type as KnowledgeItemType, filePath);
        if (success) {
            refetch();
            toast({
                title: "Success",
                description: "Item deleted successfully",
            });
        }
        return success;
    };

    if (isLoading) {
        return (
            <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                ))}
            </div>
        );
    }

    if (items.filter(item => item.agent_id === agentId).length === 0) {
        return (
            <EmptyState
                icon={FileText}
                title="No knowledge items yet"
                description="Add files, snippets, or links to provide your agent with knowledge."
                action={
                    <AddKnowledgeDropdown onSuccess={handleAddSuccess} agentId={agentId} />
                }
            />
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-semibold">Agent Knowledge</h2>
                    <p className="text-sm text-muted-foreground">
                        Manage knowledge items specific to this agent
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    <AddKnowledgeDropdown onSuccess={handleAddSuccess} agentId={agentId} />
                </div>
            </div>

            {/* Filter Tabs */}
            <Tabs value={activeFilter} onValueChange={handleFilterChange}>
                <TabsList>
                    <TabsTrigger value="all">
                        <BookOpen className="mr-2 h-4 w-4" />
                        All ({items.filter(item => item.agent_id === agentId).length})
                    </TabsTrigger>
                    <TabsTrigger value="links">
                        <LinkIcon className="mr-2 h-4 w-4" />
                        Links ({items.filter(item => item.agent_id === agentId && item.type === "link").length})
                    </TabsTrigger>
                    <TabsTrigger value="files">
                        <File className="mr-2 h-4 w-4" />
                        Files ({items.filter(item => item.agent_id === agentId && item.type === "file").length})
                    </TabsTrigger>
                    <TabsTrigger value="snippets">
                        <FileText className="mr-2 h-4 w-4" />
                        Snippets ({items.filter(item => item.agent_id === agentId && item.type === "snippet").length})
                    </TabsTrigger>
                </TabsList>
            </Tabs>

            {/* Knowledge Items List */}
            {filteredItems.length === 0 ? (
                <EmptyState
                    icon={activeFilter === "all" ? BookOpen : 
                          activeFilter === "links" ? LinkIcon :
                          activeFilter === "files" ? File : FileText}
                    title={`No ${activeFilter === "all" ? "knowledge items" : activeFilter} yet`}
                    description={`Add your first ${activeFilter === "all" ? "knowledge item" : 
                                  activeFilter === "links" ? "link" :
                                  activeFilter === "files" ? "file" : "snippet"} using the 'Add Knowledge' button above.`}
                />
            ) : (
                <div className="space-y-3">
                    {filteredItems.map((item) => (
                        <KnowledgeItemCard
                            key={item.id}
                            item={item}
                            onDelete={() => handleDelete(item.id, item.type, item.file_path)}
                            onEdit={refetch}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default AgentKnowledgeTab; 