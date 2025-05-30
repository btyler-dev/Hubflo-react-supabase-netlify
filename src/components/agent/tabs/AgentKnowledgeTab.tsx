import { useState } from "react";
import { useKnowledgeItems, useDeleteKnowledgeItem } from "@/hooks/knowledge/useKnowledgeItems";
import { EmptyState } from "@/components/ui/empty-state";
import {
    FileText,
    Plus,
    RefreshCw,
    File,
    Download,
    Trash2,
    MoreHorizontal,
    Link as LinkIcon,
    ExternalLink,
    Edit
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AddKnowledgeItemDialog from "@/components/knowledge/AddKnowledgeItemDialog";
import EditLinkDialog from "@/components/knowledge/EditLinkDialog";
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
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface AgentKnowledgeTabProps {
    agentId: string;
}

const AgentKnowledgeTab = ({ agentId }: AgentKnowledgeTabProps) => {
    const { items, isLoading, refetch } = useKnowledgeItems(undefined, agentId);
    const { deleteItem, isLoading: isDeleting } = useDeleteKnowledgeItem();
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
    const [activeItemType, setActiveItemType] = useState("files");
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
    const [fileToDelete, setFileToDelete] = useState<{ id: string, path?: string, name?: string } | null>(null);
    const [isEditLinkOpen, setIsEditLinkOpen] = useState(false);
    const [editingLinkItem, setEditingLinkItem] = useState<KnowledgeItem | null>(null);
    const { organization } = useAuth();
    const { toast } = useToast();

    // Filter items by agent and type (files, snippets, and links)
    const getItemsByType = (type: string) => {
        return items.filter(item => item.type === type && item.agent_id === agentId);
    };

    const files = getItemsByType("file");
    const snippets = getItemsByType("snippet");
    const links = getItemsByType("link");

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await refetch();
        setTimeout(() => setIsRefreshing(false), 500);
    };

    const handleSuccess = () => {
        setIsAddDialogOpen(false);
        refetch();
        toast({
            title: "Success",
            description: "Knowledge item added successfully",
        });
    };

    const handleEditSuccess = () => {
        setIsEditLinkOpen(false);
        setEditingLinkItem(null);
        refetch();
        toast({
            title: "Success",
            description: "Link updated successfully",
        });
    };

    const handleLinkClick = (item: KnowledgeItem) => {
        if (item.type === "link") {
            setEditingLinkItem(item);
            setIsEditLinkOpen(true);
        }
    };

    const openDeleteDialog = (id: string, filePath?: string, fileName?: string) => {
        setFileToDelete({ id, path: filePath, name: fileName });
    };

    const closeDeleteDialog = () => {
        setFileToDelete(null);
    };

    const handleDelete = async () => {
        if (!fileToDelete) return;

        try {
            // If it's a file with a path, try to delete from storage and OpenAI
            if (fileToDelete.path) {
                try {
                    // Delete from Supabase storage
                    const { error: storageError } = await supabase.storage
                        .from('knowledge-files')
                        .remove([fileToDelete.path]);

                    if (storageError) {
                        console.warn('Storage deletion failed:', storageError);
                    }

                    // Delete from OpenAI if it has a file_id
                    const item = items.find(i => i.id === fileToDelete.id);
                    if (item?.file_id) {
                        try {
                            await fileService.deleteFile(item.file_id);
                        } catch (openaiError) {
                            console.warn('OpenAI deletion failed:', openaiError);
                        }
                    }
                } catch (error) {
                    console.warn('File cleanup failed:', error);
                }
            }

            // Delete from database
            await deleteItem(fileToDelete.id);

            toast({
                title: "Success",
                description: "Knowledge item deleted successfully",
            });

            closeDeleteDialog();
            refetch();
        } catch (error) {
            console.error('Error deleting knowledge item:', error);
            toast({
                title: "Error",
                description: "Failed to delete knowledge item",
                variant: "destructive",
            });
        }
    };

    const downloadFile = async (fileId: string, filePath: string, fileName: string) => {
        setDownloadingFileId(fileId);
        try {
            const { data, error } = await supabase.storage
                .from('knowledge-files')
                .download(filePath);

            if (error) throw error;

            const url = URL.createObjectURL(data);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            toast({
                title: "Success",
                description: "File downloaded successfully",
            });
        } catch (error) {
            console.error('Error downloading file:', error);
            toast({
                title: "Error",
                description: "Failed to download file",
                variant: "destructive",
            });
        } finally {
            setDownloadingFileId(null);
        }
    };

    const formatFileSize = (bytes: number | null) => {
        if (!bytes) return "Unknown size";
        const kb = bytes / 1024;
        if (kb < 1024) return `${kb.toFixed(1)} KB`;
        const mb = kb / 1024;
        return `${mb.toFixed(1)} MB`;
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return "Unknown date";
        return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    };

    const renderEmptyState = (type: string) => {
        const config = {
            files: {
                icon: File,
                title: "No files yet",
                description: "Upload files to provide your agent with document-based knowledge.",
                buttonText: "Upload File"
            },
            snippet: {
                icon: FileText,
                title: "No snippets yet",
                description: "Add text snippets to provide your agent with quick reference information.",
                buttonText: "Add Snippet"
            },
            link: {
                icon: LinkIcon,
                title: "No links yet",
                description: "Add links to websites to provide your agent with external knowledge sources.",
                buttonText: "Add Link"
            }
        };

        const { icon, title, description, buttonText } = config[type] || config.files;

        return (
            <EmptyState
                icon={icon}
                title={title}
                description={description}
                action={
                    <Button onClick={() => {
                        setActiveItemType(type);
                        setIsAddDialogOpen(true);
                    }}>
                        <Plus className="mr-2 h-4 w-4" />
                        {buttonText}
                    </Button>
                }
            />
        );
    };

    const renderItemsList = (items: KnowledgeItem[], type: string) => {
        if (items.length === 0) {
            return renderEmptyState(type);
        }

        return (
            <div className="space-y-3">
                {items.map((item) => (
                    <div
                        key={item.id}
                        className={cn(
                            "flex items-center justify-between p-4 border rounded-lg transition-colors",
                            type === "link" 
                                ? "hover:bg-accent/50 cursor-pointer" 
                                : "hover:bg-accent/50"
                        )}
                        onClick={type === "link" ? () => handleLinkClick(item) : undefined}
                    >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            {type === "file" && <File className="h-5 w-5 text-blue-500 flex-shrink-0" />}
                            {type === "snippet" && <FileText className="h-5 w-5 text-green-500 flex-shrink-0" />}
                            {type === "link" && <LinkIcon className="h-5 w-5 text-purple-500 flex-shrink-0" />}

                            <div className="flex-1 min-w-0">
                                <h3 className="font-medium truncate">{item.title}</h3>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                    <span>{formatDate(item.created_at)}</span>
                                    {type === "file" && item.file_size && (
                                        <span>{formatFileSize(item.file_size)}</span>
                                    )}
                                    {type === "link" && item.url && (
                                        <span className="truncate max-w-xs">{item.url}</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
                                <DropdownMenuSeparator />

                                {type === "link" && (
                                    <DropdownMenuItem
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleLinkClick(item);
                                        }}
                                    >
                                        <Edit className="mr-2 h-4 w-4" />
                                        Edit
                                    </DropdownMenuItem>
                                )}

                                {type === "file" && item.file_path && (
                                    <DropdownMenuItem
                                        onClick={() => downloadFile(item.id, item.file_path!, item.file_name || "download")}
                                        disabled={downloadingFileId === item.id}
                                    >
                                        <Download className="mr-2 h-4 w-4" />
                                        Download
                                    </DropdownMenuItem>
                                )}

                                {type === "link" && item.url && (
                                    <DropdownMenuItem asChild>
                                        <a href={item.url} target="_blank" rel="noopener noreferrer">
                                            <ExternalLink className="mr-2 h-4 w-4" />
                                            Visit Link
                                        </a>
                                    </DropdownMenuItem>
                                )}

                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={() => openDeleteDialog(item.id, item.file_path, item.file_name)}
                                    className="text-destructive focus:text-destructive"
                                >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                ))}
            </div>
        );
    };

    if (isLoading) {
        return (
            <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                ))}
            </div>
        );
    }

    const totalItems = files.length + snippets.length + links.length;

    if (totalItems === 0) {
        return (
            <>
                <EmptyState
                    icon={FileText}
                    title="No knowledge items yet"
                    description="Add files, snippets, or links to provide your agent with knowledge."
                    action={
                        <Button onClick={() => setIsAddDialogOpen(true)}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Knowledge
                        </Button>
                    }
                />
                <AddKnowledgeItemDialog
                    open={isAddDialogOpen}
                    onOpenChange={setIsAddDialogOpen}
                    itemType={activeItemType}
                    onSuccess={handleSuccess}
                    agentId={agentId}
                />
            </>
        );
    }

    return (
        <>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Agent Knowledge</h2>
                        <p className="text-sm text-muted-foreground">
                            Manage knowledge items specific to this agent
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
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
                            Add Knowledge
                        </Button>
                    </div>
                </div>

                {/* Tabs */}
                <Tabs defaultValue="files" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="files" className="flex items-center gap-2">
                            <File className="h-4 w-4" />
                            Files ({files.length})
                        </TabsTrigger>
                        <TabsTrigger value="snippets" className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            Snippets ({snippets.length})
                        </TabsTrigger>
                        <TabsTrigger value="links" className="flex items-center gap-2">
                            <LinkIcon className="h-4 w-4" />
                            Links ({links.length})
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="files" className="mt-6">
                        {renderItemsList(files, "file")}
                    </TabsContent>

                    <TabsContent value="snippets" className="mt-6">
                        {renderItemsList(snippets, "snippet")}
                    </TabsContent>

                    <TabsContent value="links" className="mt-6">
                        {renderItemsList(links, "link")}
                    </TabsContent>
                </Tabs>
            </div>

            <AddKnowledgeItemDialog
                open={isAddDialogOpen}
                onOpenChange={setIsAddDialogOpen}
                itemType={activeItemType}
                onSuccess={handleSuccess}
                agentId={agentId}
            />

            {editingLinkItem && (
                <EditLinkDialog
                    open={isEditLinkOpen}
                    onOpenChange={setIsEditLinkOpen}
                    item={editingLinkItem}
                    onSuccess={handleEditSuccess}
                />
            )}

            <AlertDialog open={!!fileToDelete} onOpenChange={closeDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Knowledge Item</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this knowledge item? This action cannot be undone.
                            {fileToDelete?.name && ` The file "${fileToDelete.name}" will be permanently removed.`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={closeDeleteDialog}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            disabled={isDeleting}
                        >
                            {isDeleting ? "Deleting..." : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default AgentKnowledgeTab; 