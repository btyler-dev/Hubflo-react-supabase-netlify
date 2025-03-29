
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, FileText, Link, BookOpen, FileSymlink } from "lucide-react";
import KnowledgeSnippetsTab from "@/components/knowledge/KnowledgeSnippetsTab";
import KnowledgeLinksTab from "@/components/knowledge/KnowledgeLinksTab";
import KnowledgeFilesTab from "@/components/knowledge/KnowledgeFilesTab";
import AddKnowledgeItemDialog from "@/components/knowledge/AddKnowledgeItemDialog";

const KnowledgeBase = () => {
  const [activeTab, setActiveTab] = useState<"snippets" | "links" | "files">("snippets");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { organization } = useAuth();

  const handleTabChange = (value: string) => {
    setActiveTab(value as "snippets" | "links" | "files");
  };

  const getAddButtonLabel = () => {
    switch (activeTab) {
      case "snippets": return "Add Snippet";
      case "links": return "Add Link";
      case "files": return "Upload File";
      default: return "Add Item";
    }
  };

  if (!organization) {
    return (
      <MainLayout>
        <EmptyState
          icon={BookOpen}
          title="Organization Required"
          description="You need to set up an organization before you can access the Knowledge Base."
        />
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Knowledge Base</h1>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            {getAddButtonLabel()}
          </Button>
        </div>

        <Tabs defaultValue="snippets" onValueChange={handleTabChange}>
          <TabsList className="mb-8">
            <TabsTrigger value="snippets">
              <FileText className="mr-2 h-4 w-4" />
              Snippets
            </TabsTrigger>
            <TabsTrigger value="links">
              <Link className="mr-2 h-4 w-4" />
              Links
            </TabsTrigger>
            <TabsTrigger value="files">
              <FileSymlink className="mr-2 h-4 w-4" />
              Files
            </TabsTrigger>
          </TabsList>

          <TabsContent value="snippets">
            <KnowledgeSnippetsTab onEdit={() => setIsAddDialogOpen(true)} />
          </TabsContent>

          <TabsContent value="links">
            <KnowledgeLinksTab onEdit={() => setIsAddDialogOpen(true)} />
          </TabsContent>

          <TabsContent value="files">
            <KnowledgeFilesTab />
          </TabsContent>
        </Tabs>
      </div>

      <AddKnowledgeItemDialog 
        open={isAddDialogOpen} 
        onOpenChange={setIsAddDialogOpen} 
        itemType={activeTab}
      />
    </MainLayout>
  );
};

export default KnowledgeBase;
