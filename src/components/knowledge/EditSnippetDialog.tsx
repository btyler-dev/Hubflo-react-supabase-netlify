import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { KnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import EditSnippetForm from "./forms/EditSnippetForm";

interface EditSnippetDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    item: KnowledgeItem;
    onSuccess?: (item?: KnowledgeItem) => void;
}

const EditSnippetDialog = ({
    open,
    onOpenChange,
    item,
    onSuccess
}: EditSnippetDialogProps) => {
    const handleSuccess = (updatedItem?: KnowledgeItem) => {
        if (onSuccess) {
            onSuccess(updatedItem);
        } else {
            onOpenChange(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Edit Snippet</DialogTitle>
                </DialogHeader>
                <EditSnippetForm item={item} onSuccess={handleSuccess} />
            </DialogContent>
        </Dialog>
    );
};

export default EditSnippetDialog; 