
import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import KnowledgeItemCard from "./KnowledgeItemCard";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import AddKnowledgeItemDialog from "./AddKnowledgeItemDialog";
import { Skeleton } from "@/components/ui/skeleton";

const KnowledgeFilesTab = () => {
  const { items, isLoading } = useKnowledgeItems("file");
  const { deleteItem } = useDeleteKnowledgeItem();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const handleDelete = async (id: string, filePath?: string) => {
    return await deleteItem(id, "file", filePath);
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
          icon={FileText}
          title="No files yet"
          description="Upload your first file to store important documents."
          action={
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Upload File
            </Button>
          }
        />
        <AddKnowledgeItemDialog
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
          itemType="files"
        />
      </>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => (
          <KnowledgeItemCard
            key={item.id}
            item={item}
            onDelete={() => handleDelete(item.id, item.file_path || undefined)}
          />
        ))}
      </div>
      <AddKnowledgeItemDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        itemType="files"
      />
    </>
  );
};

export default KnowledgeFilesTab;
