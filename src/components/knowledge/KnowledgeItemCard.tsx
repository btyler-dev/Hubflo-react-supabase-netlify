import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Link as LinkIcon, Trash, ExternalLink, Download, Eye, Edit, CheckCircle, AlertCircle, Clock } from "lucide-react";
import { KnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { formatDistanceToNow } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import KnowledgeItemDetailDialog from "./KnowledgeItemDetailDialog";
import EditSnippetDialog from "./EditSnippetDialog";
import EditLinkDialog from "./EditLinkDialog";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface KnowledgeItemCardProps {
  item: KnowledgeItem;
  onDelete: () => Promise<boolean>;
  onEdit?: () => void;
}

const KnowledgeItemCard = ({ item, onDelete, onEdit }: KnowledgeItemCardProps) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isEditLinkOpen, setIsEditLinkOpen] = useState(false);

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
        return <FileText className="h-5 w-5 text-[#3a3e5d]" />;
      case "file":
        return <FileText className="h-5 w-5 text-green-500" />;
      case "link":
        return <LinkIcon className="h-5 w-5 text-purple-500" />;
      default:
        return <FileText className="h-5 w-5" />;
    }
  };

  const handleCardClick = () => {
    if (item.type === "snippet") {
      setIsDetailOpen(true);
    } else if (item.type === "link") {
      setIsEditLinkOpen(true);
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
            <div className="flex items-center gap-2 mb-1">
              <p className="text-sm text-muted-foreground line-clamp-1 flex-1">{item.url}</p>
              {/* Crawl status indicator */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      {item.ai_processed ? (
                        <Badge variant="outline" className="gap-1 text-xs">
                          <CheckCircle className="h-3 w-3" />
                          Indexed
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 text-xs text-muted-foreground">
                          <AlertCircle className="h-3 w-3" />
                          Not indexed
                        </Badge>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      {item.ai_processed 
                        ? `Content indexed for AI search ${item.updated_at ? formatDate(item.updated_at) : ''}`
                        : "Content not yet indexed for AI search"
                      }
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            {item.description && (
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{item.description}</p>
            )}
            {/* Show content preview if available */}
            {item.ai_processed && item.content && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-1 italic">
                {item.content.substring(0, 100)}...
              </p>
            )}
          </>
        );
      default:
        return null;
    }
  };

  const renderCardActions = () => {
    if (item.type === "file") {
      return (
        <div className="flex space-x-2">
          <Button variant="outline" size="sm" onClick={() => setIsDetailOpen(true)}>
            <Eye className="h-4 w-4 mr-1" />
            View
          </Button>
          <Button variant="outline" size="sm" onClick={downloadFile}>
            <Download className="h-4 w-4 mr-1" />
            Download
          </Button>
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
    }

    return (
      <div className="flex">
        {item.type === "snippet" && (
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-primary shrink-0 ml-2"
            onClick={(e) => {
              e.stopPropagation();
              setIsEditOpen(true);
            }}
          >
            <Edit className="h-4 w-4" />
          </Button>
        )}
        {item.type === "link" && (
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-primary shrink-0 ml-2"
            onClick={(e) => {
              e.stopPropagation();
              setIsEditLinkOpen(true);
            }}
          >
            <Edit className="h-4 w-4" />
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-destructive shrink-0 ml-2"
              onClick={(e) => {
                e.stopPropagation();
              }}
            >
              <Trash className="h-4 w-4" />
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
      {item.type === "file" && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center">
              {renderIcon()}
              <h4 className="ml-2 text-lg truncate font-medium">{item.title}</h4>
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
      )}

      {(item.type === "snippet" || item.type === "link") && (
        <Card
          className="shadow-sm hover:bg-white transition-all hover:shadow-md cursor-pointer w-full max-w-full"
          onClick={handleCardClick}
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex-1 min-w-0 mr-2 overflow-hidden">
              <div className="mb-1 flex items-center">
                {renderIcon()}
                <h4 className="font-medium text-ellipsis overflow-hidden whitespace-nowrap block ml-2">
                  {item.title}
                </h4>
              </div>
              <div>
                {item.type === "link" ? (
                  renderCardContent()
                ) : (
                  <p className="text-sm text-muted-foreground text-ellipsis overflow-hidden whitespace-nowrap block">
                    {item.description || "No description"}
                  </p>
                )}
              </div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center gap-3">
                <span>Added {formatDate(item.created_at)}</span>
                {item.type === "link" && item.ai_processed && item.updated_at && (
                  <>
                    <span className="text-muted-foreground">•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Last crawled {formatDate(item.updated_at)}
                    </span>
                  </>
                )}
              </div>
            </div>
            {renderCardActions()}
          </CardContent>
        </Card>
      )}

      <KnowledgeItemDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        item={item}
      />

      {item.type === "snippet" && (
        <EditSnippetDialog
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
          item={item}
          onSuccess={() => {
            setIsEditOpen(false);
            if (onEdit) {
              onEdit();
            }
          }}
        />
      )}

      {item.type === "link" && (
        <EditLinkDialog
          open={isEditLinkOpen}
          onOpenChange={setIsEditLinkOpen}
          item={item}
          onSuccess={() => {
            setIsEditLinkOpen(false);
            if (onEdit) {
              onEdit();
            }
          }}
        />
      )}
    </>
  );
};

export default KnowledgeItemCard;
