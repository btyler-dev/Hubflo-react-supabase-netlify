
import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import AddKnowledgeItemDialog from "./AddKnowledgeItemDialog";
import { Skeleton } from "@/components/ui/skeleton";
import KnowledgeItemCard from "./KnowledgeItemCard";
import { useToast } from "@/hooks/use-toast";

const KnowledgeSnippetsTab = () => {
  const { items, isLoading, refetch } = useKnowledgeItems("snippet");
  const { deleteItem } = useDeleteKnowledgeItem();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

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

  const handleItemCreated = async () => {
    setIsAddDialogOpen(false);
    await refetch();
    toast({
      title: "Snippet added",
      description: "Your knowledge snippet has been added successfully"
    });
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
        <h2 className="text-lg font-medium">Snippets</h2>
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
