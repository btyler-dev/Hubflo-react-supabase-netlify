import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, Plus, RefreshCw, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import AddKnowledgeItemDialog from "./AddKnowledgeItemDialog";
import { Skeleton } from "@/components/ui/skeleton";
import KnowledgeItemCard from "./KnowledgeItemCard";
import { useToast } from "@/hooks/use-toast";
import fileService, { KnowledgeItem } from "@/services/fileService";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const KnowledgeSnippetsTab = () => {
  const { items, isLoading, refetch } = useKnowledgeItems("snippet");
  const { deleteItem } = useDeleteKnowledgeItem();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const { toast } = useToast();
  const { currentOrganization, organization } = useAuth();

  // Get the organization ID from either currentOrganization or organization
  const orgId = currentOrganization?.id || organization?.id;

  // Get unsynced snippets
  const unsyncedSnippets = items.filter(item => !item.ai_processed);
  const hasUnsyncedSnippets = unsyncedSnippets.length > 0;

  const handleDelete = async (id: string) => {
    const success = await deleteItem(id, "snippet");
    if (success) {
      refetch();
      toast({
        title: "Snippet deleted",
        description: "The knowledge snippet has been deleted successfully"
      });
    }
    return success;
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  const handleSnippetUpdated = async () => {
    // Refresh snippets list after editing
    await refetch();
    toast({
      title: "Snippet updated",
      description: "Knowledge snippet has been updated and processed for AI search."
    });
  };

  const handleSyncAllSnippets = async () => {
    if (!orgId) return;

    setIsSyncing(true);
    try {
      // Use our new consolidated approach to sync all snippets as one JSON file
      const result = await fileService.updateOrganizationSnippets(orgId);

      if (result.success) {
        toast({
          title: "Snippets synced successfully",
          description: `${result.data?.snippetCount} snippets have been synced for AI search.`,
        });
        // Refresh to update the UI
        await refetch();
      } else {
        toast({
          variant: "destructive",
          title: "Failed to sync snippets",
          description: result.error || "An unknown error occurred.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to sync snippets",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleItemCreated = async (item: KnowledgeItem) => {
    setIsAddDialogOpen(false);
    await refetch();

    // Auto-sync newly created snippet
    if (item && orgId && item.type === "snippet") {
      try {
        // Use our consolidated approach to sync all snippets as one JSON file
        const result = await fileService.updateOrganizationSnippets(orgId);

        if (result.success) {
          toast({
            title: "Snippet added and synced",
            description: "Your knowledge snippet has been added and synced for AI search."
          });
        } else {
          toast({
            title: "Snippet added",
            description: "Your knowledge snippet has been added but not synced for AI search. You can sync it later.",
          });
        }
      } catch (error) {
        toast({
          title: "Snippet added",
          description: "Your knowledge snippet has been added but not synced for AI search. You can sync it later.",
        });
      }
    } else {
      toast({
        title: "Snippet added",
        description: "Your knowledge snippet has been added successfully"
      });
    }
  };

  if (isLoading) {
    return <div className="space-y-4">
      {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
    </div>;
  }

  if (items.length === 0) {
    return (
      <>
        <EmptyState
          icon={FileText}
          title="No snippets yet"
          description="Create your first knowledge snippet to store important information."
          action={
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Snippet
            </Button>
          }
        />
        <AddKnowledgeItemDialog
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
          itemType="snippets"
          onSuccess={handleItemCreated}
        />
      </>
    );
  }

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-medium">Snippets</h2>
          {hasUnsyncedSnippets && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    {unsyncedSnippets.length} unsynced
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p>These snippets are not yet synced for AI search capability.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {hasUnsyncedSnippets && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncAllSnippets}
              disabled={isSyncing || !orgId}
              className="border-amber-200 text-amber-700 hover:bg-amber-50"
              title={!orgId ? "No organization found" : ""}
            >
              {isSyncing ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              Sync {unsyncedSnippets.length} Snippets
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => setIsAddDialogOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Snippet
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <KnowledgeItemCard
            key={item.id}
            item={item}
            onDelete={() => handleDelete(item.id)}
            onEdit={handleSnippetUpdated}
          />
        ))}
      </div>

      <AddKnowledgeItemDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        itemType="snippets"
        onSuccess={handleItemCreated}
      />
    </>
  );
};

export default KnowledgeSnippetsTab;
