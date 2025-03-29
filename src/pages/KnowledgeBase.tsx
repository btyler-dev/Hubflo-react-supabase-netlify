
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, FileText, Link, BookOpen } from "lucide-react";
import KnowledgeSnippetsTab from "@/components/knowledge/KnowledgeSnippetsTab";
import KnowledgeFilesTab from "@/components/knowledge/KnowledgeFilesTab";
import KnowledgeLinksTab from "@/components/knowledge/KnowledgeLinksTab";
import AddKnowledgeItemDialog from "@/components/knowledge/AddKnowledgeItemDialog";

const KnowledgeBase = () => {
  const [activeTab, setActiveTab] = useState<"snippets" | "files" | "links">("snippets");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { organization } = useAuth();

  const handleTabChange = (value: string) => {
    setActiveTab(value as "snippets" | "files" | "links");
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
            Add {activeTab === "snippets" ? "Snippet" : activeTab === "files" ? "File" : "Link"}
          </Button>
        </div>

        <Tabs defaultValue="snippets" onValueChange={handleTabChange}>
          <TabsList className="mb-8">
            <TabsTrigger value="snippets">
              <FileText className="mr-2 h-4 w-4" />
              Snippets
            </TabsTrigger>
            <TabsTrigger value="files">
              <FileText className="mr-2 h-4 w-4" />
              Files
            </TabsTrigger>
            <TabsTrigger value="links">
              <Link className="mr-2 h-4 w-4" />
              Links
            </TabsTrigger>
          </TabsList>

          <TabsContent value="snippets">
            <KnowledgeSnippetsTab />
          </TabsContent>

          <TabsContent value="files">
            <KnowledgeFilesTab />
          </TabsContent>

          <TabsContent value="links">
            <KnowledgeLinksTab />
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
