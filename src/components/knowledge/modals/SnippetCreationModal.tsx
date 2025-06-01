import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText } from "lucide-react";
import AddSnippetForm from "../forms/AddSnippetForm";
import { KnowledgeItem } from "@/services/fileService";

interface SnippetCreationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (item?: KnowledgeItem) => void;
}

const SnippetCreationModal = ({ open, onOpenChange, onSuccess }: SnippetCreationModalProps) => {
  const handleSuccess = (item?: KnowledgeItem) => {
    if (onSuccess) {
      onSuccess(item);
    } else {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-purple-600" />
            Create Text Snippet
          </DialogTitle>
          <DialogDescription>
            Create a text snippet from your own knowledge or notes to make it searchable by agents in your organization
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          <AddSnippetForm onSuccess={handleSuccess} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SnippetCreationModal; 