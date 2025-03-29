
import { useState } from "react";
import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import KnowledgeItemCard from "./KnowledgeItemCard";
import { EmptyState } from "@/components/ui/empty-state";
import { Link as LinkIcon, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import AddKnowledgeItemDialog from "./AddKnowledgeItemDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

interface KnowledgeLinksTabProps {
  onEdit?: () => void;
}

const KnowledgeLinksTab = ({ onEdit }: KnowledgeLinksTabProps) => {
  const { items, isLoading, refetch } = useKnowledgeItems("link");
  const { deleteItem } = useDeleteKnowledgeItem();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

  const handleDelete = async (id: string) => {
    return await deleteItem(id, "link");
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  const handleAddClick = () => {
    setIsAddDialogOpen(true);
  };

  const handleSuccess = async () => {
    setIsAddDialogOpen(false);
    await refetch();
    toast({
      title: "Knowledge link created",
      description: "Your knowledge link has been added to the database",
    });
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-40 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <>
        <EmptyState
          icon={LinkIcon}
          title="No links yet"
          description="Add your first knowledge link to help your AI agent provide better responses."
          action={
            <Button onClick={handleAddClick}>
              <Plus className="mr-2 h-4 w-4" />
              Add Link
            </Button>
          }
        />
        <AddKnowledgeItemDialog
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
          itemType="links"
          onSuccess={handleSuccess}
        />
      </>
    );
  }

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-medium">Links</h2>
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
            onClick={handleAddClick}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Link
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => (
          <KnowledgeItemCard
            key={item.id}
            item={item}
            onDelete={() => handleDelete(item.id)}
            onEdit={onEdit}
          />
        ))}
      </div>
      <AddKnowledgeItemDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        itemType="links"
        onSuccess={handleSuccess}
      />
    </>
  );
};

export default KnowledgeLinksTab;
