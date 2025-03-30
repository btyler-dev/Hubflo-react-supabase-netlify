
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { FileText, Link as LinkIcon } from "lucide-react";
import AddSnippetForm from "./forms/AddSnippetForm";
import AddFileForm from "./forms/AddFileForm";
import AddLinkForm from "./forms/AddLinkForm";

interface AddKnowledgeItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemType: string;
  onSuccess?: () => void;
}

const AddKnowledgeItemDialog = ({ open, onOpenChange, itemType, onSuccess }: AddKnowledgeItemDialogProps) => {
  const [activeTab, setActiveTab] = useState(
    itemType === "snippets" 
      ? "snippets" 
      : "links"
  );

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  const handleSuccess = () => {
    if (onSuccess) {
      onSuccess();
    } else {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add to Knowledge Base</DialogTitle>
          <DialogDescription>
            Add a new item to your organization's knowledge base
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue={activeTab} onValueChange={handleTabChange}>
          <TabsList className="grid grid-cols-2 mb-6">
            <TabsTrigger value="snippets">
              <FileText className="mr-2 h-4 w-4" />
              Snippet
            </TabsTrigger>
            <TabsTrigger value="links">
              <LinkIcon className="mr-2 h-4 w-4" />
              Link
            </TabsTrigger>
            {/* Files tab temporarily hidden
            <TabsTrigger value="files">
              <FileText className="mr-2 h-4 w-4" />
              File
            </TabsTrigger>
            */}
          </TabsList>

          <TabsContent value="snippets">
            <AddSnippetForm onSuccess={handleSuccess} />
          </TabsContent>

          <TabsContent value="links">
            <AddLinkForm onSuccess={handleSuccess} />
          </TabsContent>

          {/* Files content temporarily hidden
          <TabsContent value="files">
            <AddFileForm onSuccess={handleSuccess} />
          </TabsContent>
          */}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default AddKnowledgeItemDialog;
