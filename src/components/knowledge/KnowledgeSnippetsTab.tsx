import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import AddKnowledgeItemDialog from "./AddKnowledgeItemDialog";
import { Skeleton } from "@/components/ui/skeleton";
import KnowledgeItemCard from "./KnowledgeItemCard";
import { useToast } from "@/hooks/use-toast";
import fileService, { KnowledgeItem } from "@/services/fileService";
import { useAuth } from "@/contexts/AuthContext";

const KnowledgeSnippetsTab = () => {
  const { items, isLoading, refetch } = useKnowledgeItems("snippet");
  const { deleteItem } = useDeleteKnowledgeItem();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();
  const { currentOrganization, organization } = useAuth();

  // Get the organization ID from either currentOrganization or organization
  const orgId = currentOrganization?.id || organization?.id;

  const handleDelete = async (id: string) => {
    const success = await deleteItem(id, "snippet");
    if (success) {
      refetch();
      toast({
        title: "Snippet deleted",
        description: "The knowledge snippet has been deleted successfully",
      });
    }
    return success;
  };

  const handleItemCreated = async (item: KnowledgeItem) => {
    setIsAddDialogOpen(false);
    await refetch();

    // Auto‑sync newly created snippet
    if (item && orgId && item.type === "snippet") {
      try {
        const result = await fileService.updateOrganizationSnippets(orgId);

        if (result.success) {
          toast({
            title: "Snippet added and synced",
            description: "Your knowledge snippet has been added and synced for AI search.",
          });
        } else {
          toast({
            title: "Snippet added",
            description:
              "Your knowledge snippet has been added but not synced for AI search. You can sync it later.",
          });
        }
      } catch {
        toast({
          title: "Snippet added",
          description:
            "Your knowledge snippet has been added but not synced for AI search. You can sync it later.",
        });
      }
    } else {
      toast({
        title: "Snippet added",
        description: "Your knowledge snippet has been added successfully",
      });
    }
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
      <div className="space-y-3">
        {items.map((item) => (
          <KnowledgeItemCard
            key={item.id}
            item={item}
            onDelete={() => handleDelete(item.id)}
            onEdit={refetch}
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