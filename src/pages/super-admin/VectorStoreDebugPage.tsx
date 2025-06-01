import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import MainLayout from "@/components/layout/MainLayout";
import { SuperAdminLayout } from "@/components/super-admin/SuperAdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Database, Eye, FileText, Bot, Building2, Clock, ExternalLink } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface VectorStoreData {
  id: string;
  organization_id: string;
  agent_id: string | null;
  vector_store_id: string;
  created_at: string;
  organization_name: string;
  agent_name?: string;
}

interface VectorStoreFile {
  id: string;
  object: string;
  created_at: number;
  vector_store_id: string;
  status?: string;
  chunking_strategy?: {
    type: string;
    static?: {
      max_chunk_size_tokens: number;
      chunk_overlap_tokens: number;
    };
  };
  last_error?: {
    code: string;
    message: string;
  };
}

interface VectorStoreFilesResponse {
  object: string;
  data: VectorStoreFile[];
  first_id?: string;
  last_id?: string;
  has_more: boolean;
}

const VectorStoreDebugPage = () => {
  const [selectedVectorStore, setSelectedVectorStore] = useState<VectorStoreData | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [vectorStoreFiles, setVectorStoreFiles] = useState<VectorStoreFilesResponse | null>(null);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const { toast } = useToast();

  // Fetch all vector stores with organization and agent information
  const { data: vectorStores, isLoading, error } = useQuery({
    queryKey: ["vector-stores-debug"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vector_store_mappings")
        .select(`
          *,
          organizations!vector_store_mappings_organization_id_fkey(name),
          agents!vector_store_mappings_agent_id_fkey(agent_name)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return data.map(item => ({
        id: item.id,
        organization_id: item.organization_id,
        agent_id: item.agent_id,
        vector_store_id: item.vector_store_id,
        created_at: item.created_at || "",
        organization_name: (item.organizations as any)?.name || "Unknown Organization",
        agent_name: item.agent_id && (item.agents as any)?.agent_name ? (item.agents as any).agent_name : undefined,
      })) as VectorStoreData[];
    },
  });

  const handleViewFiles = async (vectorStore: VectorStoreData) => {
    setSelectedVectorStore(vectorStore);
    setIsLoadingFiles(true);
    setIsDialogOpen(true);

    try {
      // Get the current session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        throw new Error("No valid session");
      }

      // Call the Supabase Edge Function
      const { data, error } = await supabase.functions.invoke("admin-vector-store-debug", {
        body: {
          action: "listVectorStoreFiles",
          vectorStoreId: vectorStore.vector_store_id,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      setVectorStoreFiles(data);
    } catch (error) {
      console.error("Error fetching vector store files:", error);
      toast({
        title: "Error",
        description: "Failed to fetch vector store files. Check console for details.",
        variant: "destructive",
      });
      setVectorStoreFiles({ object: "list", data: [], has_more: false });
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in_progress":
        return "bg-blue-100 text-blue-800";
      case "failed":
        return "bg-red-100 text-red-800";
      case "cancelled":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (error) {
    return (
      <MainLayout>
        <SuperAdminLayout
          title="Vector Store Debug"
          description="Debug vector stores and view their files"
        >
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-red-600">
                Error loading vector stores: {error.message}
              </p>
            </CardContent>
          </Card>
        </SuperAdminLayout>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <SuperAdminLayout
        title="Vector Store Debug"
        description="Debug vector stores and view their files"
      >
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <Database className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle>Vector Stores</CardTitle>
                <CardDescription>
                  All vector stores mapped to organizations and agents
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
              </div>
            ) : vectorStores && vectorStores.length > 0 ? (
              <div className="space-y-4">
                {vectorStores.map((store) => (
                  <Card key={store.id} className="overflow-hidden">
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{store.organization_name}</span>
                            {store.agent_name && (
                              <>
                                <span className="text-muted-foreground">→</span>
                                <Bot className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">{store.agent_name}</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <ExternalLink className="h-3 w-3" />
                              <code className="bg-muted px-1.5 py-0.5 rounded text-xs">
                                {store.vector_store_id}
                              </code>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDate(store.created_at)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {!store.agent_id && (
                            <Badge variant="secondary">Organization</Badge>
                          )}
                          {store.agent_id && (
                            <Badge variant="outline">Agent-Specific</Badge>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewFiles(store)}
                            className="flex items-center gap-2"
                          >
                            <Eye className="h-4 w-4" />
                            View Files
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-center py-8 text-muted-foreground">
                No vector stores found
              </p>
            )}
          </CardContent>
        </Card>

        {/* Files Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Vector Store Files
              </DialogTitle>
              <DialogDescription>
                {selectedVectorStore && (
                  <div className="space-y-1">
                    <div>
                      <strong>Organization:</strong> {selectedVectorStore.organization_name}
                    </div>
                    {selectedVectorStore.agent_name && (
                      <div>
                        <strong>Agent:</strong> {selectedVectorStore.agent_name}
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <strong>Vector Store ID:</strong>
                      <code className="bg-muted px-1.5 py-0.5 rounded text-xs">
                        {selectedVectorStore.vector_store_id}
                      </code>
                    </div>
                  </div>
                )}
              </DialogDescription>
            </DialogHeader>
            
            <ScrollArea className="max-h-[60vh] pr-4">
              {isLoadingFiles ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
                  <span className="ml-2">Loading files...</span>
                </div>
              ) : vectorStoreFiles ? (
                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground">
                    Found {vectorStoreFiles.data.length} file(s)
                    {vectorStoreFiles.has_more && " (partial list)"}
                  </div>
                  
                  {vectorStoreFiles.data.length > 0 ? (
                    <div className="space-y-3">
                      {vectorStoreFiles.data.map((file) => (
                        <Card key={file.id} className="p-4">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <code className="bg-muted px-2 py-1 rounded text-sm">
                                {file.id}
                              </code>
                              {file.status && (
                                <Badge className={getStatusColor(file.status)}>
                                  {file.status}
                                </Badge>
                              )}
                            </div>
                            
                            <div className="text-sm text-muted-foreground">
                              <strong>Created:</strong> {formatTimestamp(file.created_at)}
                            </div>
                            
                            {file.chunking_strategy && (
                              <div className="text-sm">
                                <strong>Chunking:</strong> {file.chunking_strategy.type}
                                {file.chunking_strategy.static && (
                                  <span className="text-muted-foreground">
                                    {" "}({file.chunking_strategy.static.max_chunk_size_tokens} tokens, {file.chunking_strategy.static.chunk_overlap_tokens} overlap)
                                  </span>
                                )}
                              </div>
                            )}
                            
                            {file.last_error && (
                              <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                                <strong>Error ({file.last_error.code}):</strong> {file.last_error.message}
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center py-8 text-muted-foreground">
                      No files found in this vector store
                    </p>
                  )}
                  
                  {/* Raw JSON Response */}
                  <details className="mt-6">
                    <summary className="cursor-pointer text-sm font-medium mb-2">
                      View Raw API Response
                    </summary>
                    <pre className="bg-muted p-4 rounded text-xs overflow-auto max-h-60">
                      {JSON.stringify(vectorStoreFiles, null, 2)}
                    </pre>
                  </details>
                </div>
              ) : (
                <p className="text-center py-8 text-muted-foreground">
                  No data available
                </p>
              )}
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </SuperAdminLayout>
    </MainLayout>
  );
};

export default VectorStoreDebugPage; 