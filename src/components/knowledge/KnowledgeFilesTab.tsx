import { useState } from "react";
import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, Plus, RefreshCw, Download, Trash, Clock, ArrowUpDown, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import AddKnowledgeItemDialog from "./AddKnowledgeItemDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { KnowledgeItem } from "@/types/knowledge";
import { formatDistanceToNow } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type SortField = "title" | "created_at" | "file_size";
type SortDirection = "asc" | "desc";

const KnowledgeFilesTab = () => {
  const { items, isLoading, refetch } = useKnowledgeItems("file");
  const { deleteItem, isLoading: isDeleting } = useDeleteKnowledgeItem();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [fileToDelete, setFileToDelete] = useState<{ id: string, path?: string, name?: string } | null>(null);
  const { toast } = useToast();

  const openDeleteDialog = (id: string, filePath?: string, fileName?: string) => {
    setFileToDelete({ id, path: filePath, name: fileName });
  };

  const closeDeleteDialog = () => {
    setFileToDelete(null);
  };

  const handleDelete = async () => {
    if (!fileToDelete || deletingFileId) return; // Prevent multiple deletes at once

    const { id, path, name } = fileToDelete;
    setDeletingFileId(id);

    try {
      const success = await deleteItem(id, "file", path);
      if (success) {
        await refetch();
        toast({
          title: "File deleted",
          description: "The file has been removed from your knowledge base",
        });
      }
    } catch (error) {
      console.error("Error deleting file:", error);
      toast({
        variant: "destructive",
        title: "Failed to delete file",
        description: "There was an error deleting the file. Please try again."
      });
    } finally {
      setDeletingFileId(null);
      closeDeleteDialog();
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  const handleSuccess = async () => {
    setIsAddDialogOpen(false);
    await refetch();
    toast({
      title: "File uploaded",
      description: "Your file has been added to the knowledge base",
    });
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // If already sorting by this field, toggle direction
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      // Default to descending for dates, ascending for other fields
      const direction = field === "created_at" ? "desc" : "asc";
      setSortField(field);
      setSortDirection(direction);
    }
  };

  const sortedItems = [...items].sort((a, b) => {
    const directionModifier = sortDirection === "asc" ? 1 : -1;

    switch (sortField) {
      case "title":
        return directionModifier * ((a.title || "").localeCompare(b.title || ""));
      case "created_at":
        return directionModifier * ((new Date(a.created_at || new Date())).getTime() - (new Date(b.created_at || new Date())).getTime());
      case "file_size":
        return directionModifier * ((a.file_size || 0) - (b.file_size || 0));
      default:
        return 0;
    }
  });

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return "Unknown";

    const kb = bytes / 1024;
    if (kb < 1024) {
      return `${kb.toFixed(1)} KB`;
    }

    const mb = kb / 1024;
    return `${mb.toFixed(1)} MB`;
  };

  const downloadFile = async (id: string, filePath: string, fileName: string) => {
    if (downloadingFileId) return; // Prevent multiple downloads at once

    setDownloadingFileId(id);

    try {
      // Validate file path format
      if (!filePath || !filePath.trim()) {
        throw new Error("Invalid file path");
      }

      // Now download the file
      const { data, error } = await supabase.storage
        .from("knowledge_files")
        .download(filePath);

      if (error) {
        console.error("Storage download error:", error);
        throw new Error(`Download failed: ${error.message}`);
      }

      if (!data) {
        throw new Error("No data received from storage");
      }

      // Create a download link and trigger it
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName || "download";
      document.body.appendChild(link);
      link.click();

      // Clean up
      setTimeout(() => {
        URL.revokeObjectURL(url);
        document.body.removeChild(link);
      }, 100);

      toast({
        title: "Download started",
        description: `Downloading ${fileName}`,
      });
    } catch (error) {
      console.error("Error downloading file:", error);
      toast({
        variant: "destructive",
        title: "Download failed",
        description: error instanceof Error
          ? error.message
          : "The file could not be downloaded. It may have been deleted or moved.",
        action: (
          <div className="flex items-center">
            <AlertCircle className="h-4 w-4 mr-1" />
          </div>
        )
      });
    } finally {
      setDownloadingFileId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-medium">Files</h2>
          <Skeleton className="h-9 w-32" />
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <>
        <EmptyState
          icon={FileText}
          title="No files yet"
          description="Upload your first file to store important documents."
          action={
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Upload File
            </Button>
          }
        />
        <AddKnowledgeItemDialog
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
          itemType="files"
          onSuccess={handleSuccess}
        />
      </>
    );
  }

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-medium">Files ({items.length})</h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setIsAddDialogOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Upload File
          </Button>
        </div>
      </div>

      <div className="rounded-md border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[45%]">
                <div className="flex items-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex items-center gap-1 font-medium -ml-3 px-3"
                    onClick={() => handleSort("title")}
                  >
                    Name
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </div>
              </TableHead>
              <TableHead className="w-[25%]">
                <div className="flex items-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex items-center gap-1 font-medium -ml-3 px-3"
                    onClick={() => handleSort("created_at")}
                  >
                    Uploaded
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </div>
              </TableHead>
              <TableHead className="w-[15%]">
                <div className="flex items-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex items-center gap-1 font-medium -ml-3 px-3"
                    onClick={() => handleSort("file_size")}
                  >
                    Size
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </div>
              </TableHead>
              <TableHead className="w-[15%] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedItems.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/50">
                <TableCell>
                  <div className="flex items-center gap-2 max-w-full overflow-hidden">
                    <FileText className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                    <span className="truncate font-medium" title={item.title || item.file_name}>
                      {item.title || item.file_name}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3 w-3 flex-shrink-0" />
                    <span>{item.created_at ? formatDistanceToNow(new Date(item.created_at), { addSuffix: true }) : 'Unknown'}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {formatFileSize(item.file_size)}
                </TableCell>
                <TableCell align="right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      title="Download file"
                      disabled={!item.file_path || downloadingFileId === item.id || deletingFileId === item.id}
                      onClick={() => item.file_path && downloadFile(item.id, item.file_path, item.file_name || "file")}
                    >
                      {downloadingFileId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      title="Delete file"
                      disabled={deletingFileId === item.id || downloadingFileId === item.id}
                      onClick={() => openDeleteDialog(item.id, item.file_path || undefined, item.file_name)}
                    >
                      {deletingFileId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-destructive" />
                      ) : (
                        <Trash className="h-4 w-4 text-destructive" />
                      )}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!fileToDelete} onOpenChange={(open) => !open && closeDeleteDialog()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete file</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{fileToDelete?.name || 'this file'}"? This action cannot be undone and the file will be permanently removed from your knowledge base.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingFileId}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={!!deletingFileId}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingFileId ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>Delete</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AddKnowledgeItemDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        itemType="files"
        onSuccess={handleSuccess}
      />
    </>
  );
};

export default KnowledgeFilesTab;
