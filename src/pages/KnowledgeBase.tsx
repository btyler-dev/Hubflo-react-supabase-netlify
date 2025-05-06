import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, FileText, Link, BookOpen, File } from "lucide-react";
import KnowledgeSnippetsTab from "@/components/knowledge/KnowledgeSnippetsTab";
import KnowledgeLinksTab from "@/components/knowledge/KnowledgeLinksTab";
import KnowledgeFilesTab from "@/components/knowledge/KnowledgeFilesTab";
import AddKnowledgeItemDialog from "@/components/knowledge/AddKnowledgeItemDialog";
import { useToast } from "@/hooks/use-toast";
import PageHeader from "@/components/layout/PageHeader";

const KnowledgeBase = () => {
  const [activeTab, setActiveTab] = useState<"snippets" | "links" | "files">("snippets");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { organization } = useAuth();
  const { toast } = useToast();

  const handleTabChange = (value: string) => {
    setActiveTab(value as "snippets" | "links" | "files");
  };

  const handleAddSuccess = () => {
    setIsAddDialogOpen(false);
    toast({
      title: "Item added",
      description: `Your knowledge ${activeTab === "snippets" ? "snippet" : activeTab === "links" ? "link" : "file"
        } has been added successfully`,
    });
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
      <PageHeader title="Knowledge Base" />

      <div className="container mx-auto py-6 max-w-4xl">
        <Tabs defaultValue="snippets" onValueChange={handleTabChange}>
          <div className="flex justify-between items-center mb-6">
            <TabsList>
              <TabsTrigger value="snippets">
                <FileText className="mr-2 h-4 w-4 text-[#3a3e5d]" />
                Snippets
              </TabsTrigger>
              <TabsTrigger value="links">
                <Link className="mr-2 h-4 w-4" />
                Links
              </TabsTrigger>
              <TabsTrigger value="files">
                <File className="mr-2 h-4 w-4" />
                Files
              </TabsTrigger>
            </TabsList>

            <Button onClick={() => setIsAddDialogOpen(true)} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add {activeTab === "snippets" ? "Snippet" : activeTab === "links" ? "Link" : "File"}
            </Button>
          </div>

          <TabsContent value="snippets" className="overflow-hidden w-full">
            <KnowledgeSnippetsTab />
          </TabsContent>

          <TabsContent value="links" className="overflow-hidden w-full">
            <KnowledgeLinksTab />
          </TabsContent>

          <TabsContent value="files" className="overflow-hidden w-full">
            <KnowledgeFilesTab />
          </TabsContent>
        </Tabs>
      </div>

      <AddKnowledgeItemDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        itemType={activeTab}
        onSuccess={handleAddSuccess}
      />
    </MainLayout>
  );
};

export default KnowledgeBase;