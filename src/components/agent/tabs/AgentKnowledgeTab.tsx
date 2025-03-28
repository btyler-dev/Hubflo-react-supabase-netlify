
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Save, Upload, Trash, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

type AgentKnowledgeTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

type KnowledgeFile = {
  id: string;
  file_name: string;
  file_url: string;
  file_type: string | null;
  file_size: number | null;
  created_at: string | null;
};

const AgentKnowledgeTab = ({ agent, updateAgent }: AgentKnowledgeTabProps) => {
  const [instructions, setInstructions] = useState(agent.instructions || "");
  const [restrictions, setRestrictions] = useState(agent.restrictions || "");
  const [servicesOverview, setServicesOverview] = useState(agent.services_overview || "");
  const [businessOverview, setBusinessOverview] = useState(agent.business_overview || "");
  const [importantInstructions, setImportantInstructions] = useState(agent.important_instructions || "");
  
  const [isSavingInstructions, setIsSavingInstructions] = useState(false);
  const [isSavingRestrictions, setIsSavingRestrictions] = useState(false);
  const [isSavingServicesOverview, setIsSavingServicesOverview] = useState(false);
  const [isSavingBusinessOverview, setIsSavingBusinessOverview] = useState(false);
  const [isSavingImportantInstructions, setIsSavingImportantInstructions] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [knowledgeFiles, setKnowledgeFiles] = useState<KnowledgeFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(true);
  
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Fetch knowledge files
  useEffect(() => {
    const fetchKnowledgeFiles = async () => {
      if (!agent || !agent.id) return;
      
      try {
        const { data, error } = await supabase
          .from('agent_knowledge_files')
          .select('*')
          .eq('agent_id', agent.id);
        
        if (error) throw error;
        
        setKnowledgeFiles(data || []);
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Failed to load knowledge files",
          description: error.message || "An unexpected error occurred.",
        });
      } finally {
        setIsLoadingFiles(false);
      }
    };
    
    fetchKnowledgeFiles();
  }, [agent]);
  
  const handleSaveInstructions = async () => {
    setIsSavingInstructions(true);
    await updateAgent({ instructions });
    setIsSavingInstructions(false);
  };
  
  const handleSaveRestrictions = async () => {
    setIsSavingRestrictions(true);
    await updateAgent({ restrictions });
    setIsSavingRestrictions(false);
  };
  
  const handleSaveServicesOverview = async () => {
    setIsSavingServicesOverview(true);
    await updateAgent({ services_overview: servicesOverview });
    setIsSavingServicesOverview(false);
  };
  
  const handleSaveBusinessOverview = async () => {
    setIsSavingBusinessOverview(true);
    await updateAgent({ business_overview: businessOverview });
    setIsSavingBusinessOverview(false);
  };
  
  const handleSaveImportantInstructions = async () => {
    setIsSavingImportantInstructions(true);
    await updateAgent({ important_instructions: importantInstructions });
    setIsSavingImportantInstructions(false);
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !agent.id) return;
    
    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: "Please upload a file smaller than 10MB.",
      });
      return;
    }
    
    setIsUploadingFile(true);
    
    try {
      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${file.name}`;
      const filePath = `knowledge/${agent.id}/${fileName}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('agent_files')
        .upload(filePath, file);
      
      if (uploadError) throw uploadError;
      
      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from('agent_files')
        .getPublicUrl(filePath);
      
      // Save file metadata to database
      const { data: fileData, error: fileError } = await supabase
        .from('agent_knowledge_files')
        .insert({
          agent_id: agent.id,
          file_name: file.name,
          file_url: publicUrlData.publicUrl,
          file_type: file.type,
          file_size: file.size,
          uploaded_by: user?.id
        })
        .select()
        .single();
      
      if (fileError) throw fileError;
      
      // Update local state
      setKnowledgeFiles(prev => [...prev, fileData]);
      
      toast({
        title: "File uploaded",
        description: "Your knowledge file has been uploaded successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to upload file",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsUploadingFile(false);
      
      // Reset file input
      if (e.target) {
        e.target.value = '';
      }
    }
  };
  
  const handleDeleteFile = async (fileId: string, filePath: string) => {
    if (!confirm("Are you sure you want to delete this file?")) return;
    
    try {
      // Delete from database
      const { error: dbError } = await supabase
        .from('agent_knowledge_files')
        .delete()
        .eq('id', fileId);
      
      if (dbError) throw dbError;
      
      // Extract storage path from public URL
      const storagePathMatch = filePath.match(/agent_files\/(.+)$/);
      if (storagePathMatch && storagePathMatch[1]) {
        // Delete from storage
        const { error: storageError } = await supabase.storage
          .from('agent_files')
          .remove([storagePathMatch[1]]);
        
        if (storageError) {
          console.error("Failed to delete file from storage:", storageError);
        }
      }
      
      // Update local state
      setKnowledgeFiles(prev => prev.filter(file => file.id !== fileId));
      
      toast({
        title: "File deleted",
        description: "Your knowledge file has been deleted successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to delete file",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };
  
  // Helper for formatting file size
  const formatFileSize = (bytes: number | null) => {
    if (bytes === null) return "Unknown size";
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Knowledge Files</CardTitle>
          <CardDescription>
            Upload documents and files that your agent should use as knowledge sources.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <label 
              htmlFor="file-upload" 
              className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground ring-offset-background transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer disabled:pointer-events-none disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              Upload File
              <input 
                id="file-upload" 
                type="file" 
                className="hidden"
                onChange={handleFileUpload}
                disabled={isUploadingFile}
              />
            </label>
            <p className="text-sm text-muted-foreground mt-2">
              Supported file types: PDF, DOCX, TXT, CSV, etc. (Max size: 10MB)
            </p>
            {isUploadingFile && (
              <div className="flex items-center mt-2 text-sm text-muted-foreground">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
                Uploading...
              </div>
            )}
          </div>
          
          <div className="border rounded-md divide-y">
            {isLoadingFiles ? (
              <div className="p-4 text-center text-muted-foreground">
                Loading files...
              </div>
            ) : knowledgeFiles.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                No knowledge files uploaded yet.
              </div>
            ) : (
              knowledgeFiles.map(file => (
                <div key={file.id} className="p-3 flex items-center justify-between">
                  <div className="flex items-center">
                    <FileText className="h-5 w-5 text-muted-foreground mr-2" />
                    <div>
                      <p className="font-medium">{file.file_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.file_size)} • Uploaded {file.created_at ? new Date(file.created_at).toLocaleDateString() : 'Unknown date'}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      asChild
                    >
                      <a href={file.file_url} target="_blank" rel="noopener noreferrer">
                        View
                      </a>
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleDeleteFile(file.id, file.file_url)}
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Instructions</CardTitle>
          <CardDescription>
            Provide custom instructions for how your agent should respond to users.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Enter custom instructions for your agent..."
            className="min-h-[150px]"
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSaveInstructions} disabled={isSavingInstructions}>
            {isSavingInstructions && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Instructions
          </Button>
        </CardFooter>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Restrictions</CardTitle>
          <CardDescription>
            Specify topics or responses that your agent should avoid.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={restrictions}
            onChange={(e) => setRestrictions(e.target.value)}
            placeholder="Enter topics or responses your agent should avoid..."
            className="min-h-[150px]"
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSaveRestrictions} disabled={isSavingRestrictions}>
            {isSavingRestrictions && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Restrictions
          </Button>
        </CardFooter>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Important Instructions</CardTitle>
          <CardDescription>
            Add critical instructions that your agent must follow.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={importantInstructions}
            onChange={(e) => setImportantInstructions(e.target.value)}
            placeholder="Enter critical instructions your agent must follow..."
            className="min-h-[150px]"
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSaveImportantInstructions} disabled={isSavingImportantInstructions}>
            {isSavingImportantInstructions && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Important Instructions
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default AgentKnowledgeTab;
