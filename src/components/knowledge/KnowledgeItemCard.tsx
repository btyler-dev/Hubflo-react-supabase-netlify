
import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Link as LinkIcon, Trash, ExternalLink, Download, Eye, Edit } from "lucide-react";
import { KnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { formatDistanceToNow } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import KnowledgeItemDetailDialog from "./KnowledgeItemDetailDialog";

interface KnowledgeItemCardProps {
  item: KnowledgeItem;
  onDelete: () => Promise<boolean>;
  onEdit?: () => void;
}

const KnowledgeItemCard = ({ item, onDelete, onEdit }: KnowledgeItemCardProps) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Unknown date";
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  };

  const getFileSize = (sizeInBytes: number | null) => {
    if (sizeInBytes === null) return "Unknown size";
    const kb = sizeInBytes / 1024;
    if (kb < 1024) {
      return `${kb.toFixed(1)} KB`;
    }
    const mb = kb / 1024;
    return `${mb.toFixed(1)} MB`;
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDelete();
    setIsDeleting(false);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEdit) {
      onEdit();
    }
  };

  const downloadFile = async () => {
    if (item.type !== "file" || !item.file_path) return;

    try {
      const { data, error } = await supabase.storage
        .from("knowledge_files")
        .download(item.file_path);

      if (error) {
        throw error;
      }

      // Create a download link
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = item.file_name || "download";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading file:", error);
    }
  };

  const renderIcon = () => {
    switch (item.type) {
      case "snippet":
        return <FileText className="h-5 w-5 text-blue-500" />;
      case "file":
        return <FileText className="h-5 w-5 text-green-500" />;
      case "link":
        return <LinkIcon className="h-5 w-5 text-purple-500" />;
      default:
        return <FileText className="h-5 w-5" />;
    }
  };

  const renderCardContent = () => {
    switch (item.type) {
      case "snippet":
        return (
          <p className="text-sm text-muted-foreground line-clamp-3">
            {item.description || "No description provided"}
          </p>
        );
      case "file":
        return (
          <div className="text-sm text-muted-foreground">
            <p>{item.file_name}</p>
            <p>{item.file_type} • {getFileSize(item.file_size)}</p>
          </div>
        );
      case "link":
        return (
          <>
            <p className="text-sm text-muted-foreground line-clamp-1">{item.url}</p>
            {item.description && (
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{item.description}</p>
            )}
          </>
        );
      default:
        return null;
    }
  };

  const renderCardActions = () => {
    const viewButton = (
      <Button variant="outline" size="sm" onClick={() => setIsDetailOpen(true)}>
        <Eye className="h-4 w-4 mr-1" />
        View
      </Button>
    );

    const editButton = onEdit && (
      <Button variant="outline" size="sm" onClick={handleEdit}>
        <Edit className="h-4 w-4 mr-1" />
        Edit
      </Button>
    );

    const typeSpecificButton = () => {
      switch (item.type) {
        case "file":
          return (
            <Button variant="outline" size="sm" onClick={downloadFile}>
              <Download className="h-4 w-4 mr-1" />
              Download
            </Button>
          );
        case "link":
          return (
            <Button variant="outline" size="sm" asChild>
              <a href={item.url || "#"} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-1" />
                Visit
              </a>
            </Button>
          );
        default:
          return null;
      }
    };

    return (
      <div className="flex space-x-2">
        {viewButton}
        {editButton}
        {typeSpecificButton()}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <Trash className="h-4 w-4 mr-1" />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the
                knowledge item.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? (
                  <>
                    <span className="h-4 w-4 mr-1 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center">
            {renderIcon()}
            <CardTitle className="ml-2 text-lg truncate">{item.title}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>{renderCardContent()}</CardContent>
        <CardFooter className="flex justify-between pt-1">
          <div className="text-xs text-muted-foreground">
            Added {formatDate(item.created_at)}
          </div>
          <div className="flex space-x-2">
            {renderCardActions()}
          </div>
        </CardFooter>
      </Card>

      <KnowledgeItemDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        item={item}
      />
    </>
  );
};

export default KnowledgeItemCard;
