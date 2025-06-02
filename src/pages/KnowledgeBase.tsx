import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, Link, BookOpen, File } from "lucide-react";
import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import KnowledgeItemCard from "@/components/knowledge/KnowledgeItemCard";
import AddKnowledgeDropdown from "@/components/knowledge/AddKnowledgeDropdown";
import { useToast } from "@/hooks/use-toast";
import PageHeader from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";

type FilterType = "all" | "links" | "files" | "snippets";

const KnowledgeBase = () => {
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const { organization } = useAuth();
  const { toast } = useToast();
  
  // Get all knowledge items (organization-level only, no agent_id)
  const { items, isLoading, refetch } = useKnowledgeItems();
  const { deleteItem } = useDeleteKnowledgeItem();
  
  // Filter items based on the active filter and exclude agent-specific items
  const filteredItems = items.filter(item => {
    // Only show organization-level knowledge (no agent_id)
    if (item.agent_id) return false;
    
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

  const handleAddSuccess = () => {
    refetch();
    toast({
      title: "Knowledge added",
      description: "Your knowledge item has been added successfully",
    });
  };

  const handleDelete = async (id: string, type: string) => {
    const success = await deleteItem(id, type as any);
    if (success) {
      refetch();
      toast({
        title: "Item deleted",
        description: "The knowledge item has been deleted successfully",
      });
    }
    return success;
  };

  if (!organization) {
    return (
      <MainLayout>
        <PageHeader title="Knowledge Base" />
        <div className="flex-1 overflow-auto">
          <div className="container mx-auto py-6">
            <EmptyState
              icon={BookOpen}
              title="Organization Required"
              description="You need to set up an organization before you can access the Knowledge Base."
            />
          </div>
        </div>
      </MainLayout>
    );
  }

  if (isLoading) {
    return (
      <MainLayout>
        <PageHeader title="Knowledge Base" />
        <div className="flex-1 overflow-auto">
          <div className="container mx-auto py-6 max-w-4xl">
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      {/* Fixed PageHeader */}
      <PageHeader title="Knowledge Base" />

      {/* Scrollable content area */}
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto py-6 max-w-4xl">
          <div className="flex justify-between items-center mb-6">
            <Tabs value={activeFilter} onValueChange={handleFilterChange}>
              <TabsList>
                <TabsTrigger value="all">
                  <BookOpen className="mr-2 h-4 w-4" />
                  All ({items.filter(item => !item.agent_id).length})
                </TabsTrigger>
                <TabsTrigger value="links">
                  <Link className="mr-2 h-4 w-4" />
                  Links ({items.filter(item => !item.agent_id && item.type === "link").length})
                </TabsTrigger>
                <TabsTrigger value="files">
                  <File className="mr-2 h-4 w-4" />
                  Files ({items.filter(item => !item.agent_id && item.type === "file").length})
                </TabsTrigger>
                <TabsTrigger value="snippets">
                  <FileText className="mr-2 h-4 w-4 text-[#3a3e5d]" />
                  Snippets ({items.filter(item => !item.agent_id && item.type === "snippet").length})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <AddKnowledgeDropdown onSuccess={handleAddSuccess} />
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState
              icon={activeFilter === "all" ? BookOpen : 
                    activeFilter === "links" ? Link :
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
                  onDelete={() => handleDelete(item.id, item.type)}
                  onEdit={refetch}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default KnowledgeBase;