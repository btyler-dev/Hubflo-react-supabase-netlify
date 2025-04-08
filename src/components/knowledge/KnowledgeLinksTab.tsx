
import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { EmptyState } from "@/components/ui/empty-state";
import { Link as LinkIcon, Plus, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import AddKnowledgeItemDialog from "./AddKnowledgeItemDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import KnowledgeItemDetailDialog from "./KnowledgeItemDetailDialog";
import { useToast } from "@/hooks/use-toast";

const KnowledgeLinksTab = () => {
  const { items, isLoading, refetch } = useKnowledgeItems("link");
  const { deleteItem } = useDeleteKnowledgeItem();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const { toast } = useToast();

  const handleDelete = async (id: string) => {
    const success = await deleteItem(id, "link");
    if (success) {
      refetch();
    }
    return success;
  };

  const handleItemClick = (item: any) => {
    setSelectedItem(item);
    setIsDetailOpen(true);
  };
  
  const handleItemCreated = async () => {
    setIsAddDialogOpen(false);
    await refetch();
    toast({
      title: "Link added",
      description: "Your knowledge link has been added successfully",
    });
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
          icon={LinkIcon}
          title="No links yet"
          description="Add your first link to bookmark important resources."
          action={
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Link
            </Button>
          }
        />
        <AddKnowledgeItemDialog
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
          itemType="links"
          onSuccess={handleItemCreated}
        />
      </>
    );
  }

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-medium">Links</h2>
        <Button 
          size="sm" 
          onClick={() => setIsAddDialogOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Link
        </Button>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <Card 
            key={item.id} 
            className="hover:bg-muted/50 transition-colors cursor-pointer"
            onClick={() => handleItemClick(item)}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <LinkIcon className="h-5 w-5 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">{item.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    Added {format(new Date(item.created_at), "MMM d, yyyy")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(item.url, '_blank');
                  }}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-muted-foreground hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(item.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <AddKnowledgeItemDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        itemType="links"
        onSuccess={handleItemCreated}
      />
      
      {selectedItem && (
        <KnowledgeItemDetailDialog
          open={isDetailOpen}
          onOpenChange={setIsDetailOpen}
          item={selectedItem}
        />
      )}
    </>
  );
};

export default KnowledgeLinksTab;
