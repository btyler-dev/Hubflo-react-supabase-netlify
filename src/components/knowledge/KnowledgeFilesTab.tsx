import { useState } from "react";
import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { EmptyState } from "@/components/ui/empty-state";
import {
  FileText,
  Plus,
  RefreshCw,
  AlertCircle,
  FolderTree,
  CircleArrowRight,
  Folder,
  FolderOpen,
  Building,
  MoreHorizontal,
  Download,
  Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AddKnowledgeItemDialog from "./AddKnowledgeItemDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { KnowledgeItem } from "@/types/knowledge";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { useAgentList } from "@/hooks/agent/useAgentList";
import { useAuth } from "@/contexts/AuthContext";
import fileService from "@/services/fileService";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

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
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [fileToTransfer, setFileToTransfer] = useState<KnowledgeItem | null>(null);
  const [transferTargetAgentId, setTransferTargetAgentId] = useState<string | null>(null);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const { agents, isLoading: isAgentsLoading } = useAgentList();
  const { organization } = useAuth();
  const { toast } = useToast();

  const openDeleteDialog = (id: string, filePath?: string, fileName?: string) => {
    setFileToDelete({ id, path: filePath, name: fileName });
  };

  const closeDeleteDialog = () => {
    setFileToDelete(null);
  };

  const openTransferDialog = (file: KnowledgeItem) => {
    setFileToTransfer(file);
    setTransferTargetAgentId(null);
    setIsTransferDialogOpen(true);
  };

  const closeTransferDialog = () => {
    setFileToTransfer(null);
    setTransferTargetAgentId(null);
    setIsTransferDialogOpen(false);
  };

  const handleDelete = async (id: string, filePath?: string) => {
    if (deletingFileId) return false;

    setDeletingFileId(id);

    try {
      const success = await deleteItem(id, "file", filePath);
      if (success) {
        await refetch();
        toast({
          title: "File deleted",
          description: "The file has been removed from your knowledge base",
        });
      }
      return success;
    } catch (error) {
      console.error("Error deleting file:", error);
      toast({
        variant: "destructive",
        title: "Failed to delete file",
        description: "There was an error deleting the file. Please try again."
      });
      return false;
    } finally {
      setDeletingFileId(null);
    }
  };

  const handleTransferFile = async () => {
    if (!fileToTransfer || !transferTargetAgentId || !organization?.id || isTransferring) return;

    setIsTransferring(true);

    try {
      const fileId = fileToTransfer.ai_file_id;

      if (!fileId) {
        throw new Error("File ID not found");
      }

      const sourceAgentId = fileToTransfer.agent_id || null;

      const response = await fileService.transferFile(
        fileId,
        transferTargetAgentId,
        sourceAgentId,
        organization.id
      );

      if (!response.success) {
        throw new Error(response.error || "Failed to transfer file");
      }

      await refetch();
      toast({
        title: "File transferred",
        description: `The file has been transferred successfully`,
      });

      closeTransferDialog();
    } catch (error: any) {
      console.error("Error transferring file:", error);
      toast({
        variant: "destructive",
        title: "Failed to transfer file",
        description: error.message || "There was an error transferring the file. Please try again."
      });
    } finally {
      setIsTransferring(false);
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

  const downloadFile = async (id: string, filePath: string, fileName: string) => {
    if (downloadingFileId) return;

    setDownloadingFileId(id);

    try {
      if (!filePath || !filePath.trim()) {
        throw new Error("Invalid file path");
      }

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

      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName || "download";
      document.body.appendChild(link);
      link.click();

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
      });
    } finally {
      setDownloadingFileId(null);
    }
  };

  // Get files for the selected agent/organization
  const getFilesForAgent = (agentId: string | null) => {
    return items.filter(item => item.agent_id === agentId);
  };

  // Get agent name by ID
  const getAgentName = (agentId: string | null) => {
    if (!agentId) return "Organization Files";
    const agent = agents.find(a => a.id === agentId);
    return agent ? agent.title : "Unknown Agent";
  };

  // Get file count for agent
  const getFileCount = (agentId: string | null) => {
    return getFilesForAgent(agentId).length;
  };

  // Format file size
  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return "Unknown size";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    return `${mb.toFixed(1)} MB`;
  };

  // Format date
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Unknown date";
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  };

  if (isLoading || isAgentsLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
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
          agentId={selectedAgentId}
        />
      </>
    );
  }

  const currentFiles = getFilesForAgent(selectedAgentId);

  return (
    <>
      <div className="flex h-[600px] border rounded-lg overflow-hidden bg-background">
        {/* Sidebar - Agent Folders */}
        <div className="w-64 border-r bg-muted/30">
          <div className="p-4 border-b">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm">Knowledge Base</h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="h-6 w-6"
              >
                <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          <div className="p-2">
            {/* Organization Files */}
            <div
              className={cn(
                "flex items-center gap-2 p-2 rounded-md cursor-pointer hover:bg-accent transition-colors",
                selectedAgentId === null && "bg-accent"
              )}
              onClick={() => setSelectedAgentId(null)}
            >
              <Building className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm flex-1">Organization Files</span>
              <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                {getFileCount(null)}
              </span>
            </div>

            {/* Agent Folders */}
            <div className="mt-2">
              <div className="text-xs font-medium text-muted-foreground px-2 py-1 uppercase tracking-wide">
                Agents
              </div>
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className={cn(
                    "flex items-center gap-2 p-2 rounded-md cursor-pointer hover:bg-accent transition-colors",
                    selectedAgentId === agent.id && "bg-accent"
                  )}
                  onClick={() => setSelectedAgentId(agent.id)}
                >
                  {selectedAgentId === agent.id ? (
                    <FolderOpen className="h-4 w-4 text-blue-500" />
                  ) : (
                    <Folder className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className="text-sm flex-1 truncate">{agent.title}</span>
                  <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {getFileCount(agent.id)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b bg-background">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">{getAgentName(selectedAgentId)}</h2>
                <p className="text-sm text-muted-foreground">
                  {currentFiles.length} {currentFiles.length === 1 ? 'file' : 'files'}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setIsAddDialogOpen(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Upload File
              </Button>
            </div>
          </div>

          {/* File List */}
          <div className="flex-1 overflow-auto">
            {currentFiles.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No files in this folder</h3>
                  <p className="text-muted-foreground mb-4">
                    Upload files to {selectedAgentId ? 'this agent' : 'the organization'}
                  </p>
                  <Button onClick={() => setIsAddDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Upload File
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4">
                <div className="space-y-2">
                  {currentFiles.map((file) => (
                    <ContextMenu key={file.id}>
                      <ContextMenuTrigger asChild>
                        <div
                          className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors group cursor-pointer"
                        >
                          <FileText className="h-8 w-8 text-red-500 flex-shrink-0" />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium truncate">{file.title}</h4>
                              {file.ai_processed && (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                                  AI Ready
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                              <span>{file.file_name}</span>
                              <span>{formatFileSize(file.file_size)}</span>
                              <span>{formatDate(file.created_at)}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                downloadFile(file.id, file.file_path || "", file.file_name || "download");
                              }}
                              disabled={downloadingFileId === file.id}
                            >
                              <Download className="h-4 w-4" />
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>File Actions</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => downloadFile(file.id, file.file_path || "", file.file_name || "download")}>
                                  <Download className="mr-2 h-4 w-4" />
                                  Download
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => openTransferDialog(file)}>
                                  <CircleArrowRight className="mr-2 h-4 w-4" />
                                  Move to Another Agent
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => openDeleteDialog(file.id, file.file_path, file.file_name)}
                                  className="text-destructive"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </ContextMenuTrigger>
                      <ContextMenuContent>
                        <ContextMenuLabel>{file.title}</ContextMenuLabel>
                        <ContextMenuSeparator />
                        <ContextMenuItem
                          onClick={() => downloadFile(file.id, file.file_path || "", file.file_name || "download")}
                          disabled={downloadingFileId === file.id}
                        >
                          <Download className="mr-2 h-4 w-4" />
                          Download
                        </ContextMenuItem>
                        <ContextMenuSeparator />
                        <ContextMenuItem onClick={() => openTransferDialog(file)}>
                          <CircleArrowRight className="mr-2 h-4 w-4" />
                          Move to Another Agent
                        </ContextMenuItem>
                        <ContextMenuSeparator />
                        <ContextMenuItem
                          onClick={() => openDeleteDialog(file.id, file.file_path, file.file_name)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <AddKnowledgeItemDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        itemType="files"
        onSuccess={handleSuccess}
        agentId={selectedAgentId}
      />

      <AlertDialog open={!!fileToDelete} onOpenChange={closeDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the file
              {fileToDelete?.name ? ` "${fileToDelete.name}"` : ""}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => fileToDelete && handleDelete(fileToDelete.id, fileToDelete.path)}
              disabled={isDeleting}
            >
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

      <AlertDialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Move File to Another Agent</AlertDialogTitle>
            <AlertDialogDescription>
              Select the agent you want to move this file to.
              {fileToTransfer?.title && ` The file "${fileToTransfer.title}" will be moved to the selected agent.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="py-4">
            <div className="space-y-2">
              {agents
                .filter(agent => agent.id !== fileToTransfer?.agent_id)
                .map((agent) => (
                  <div
                    key={agent.id}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent transition-colors",
                      transferTargetAgentId === agent.id && "bg-accent border-primary"
                    )}
                    onClick={() => setTransferTargetAgentId(agent.id)}
                  >
                    <Folder className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{agent.title}</span>
                  </div>
                ))}
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={closeTransferDialog}>Cancel</AlertDialogCancel>
            <Button
              onClick={handleTransferFile}
              disabled={!transferTargetAgentId || isTransferring}
            >
              {isTransferring ? (
                <>
                  <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Moving...
                </>
              ) : (
                <>
                  <CircleArrowRight className="mr-2 h-4 w-4" />
                  Move File
                </>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default KnowledgeFilesTab;
