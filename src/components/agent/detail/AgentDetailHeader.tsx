
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, Check, Edit, Upload, Image } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger 
} from "@/components/ui/popover";
import ImageLibraryPicker from "@/components/common/ImageLibraryPicker";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type AgentDetailHeaderProps = {
  agent: any;
  error?: string | null;
  updateAgent?: (data: Partial<any>) => Promise<boolean>;
  children?: React.ReactNode;
  actions?: React.ReactNode;
};

const AgentDetailHeader = ({ agent, error, updateAgent, children, actions }: AgentDetailHeaderProps) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [title, setTitle] = useState(agent?.title || "");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  if (error) {
    return (
      <div className="text-center p-8">
        <h2 className="text-2xl font-bold mb-4">Error</h2>
        <p className="text-muted-foreground mb-6">{error || "Agent not found"}</p>
        <Button asChild>
          <Link to="/agents">Back to Agents</Link>
        </Button>
      </div>
    );
  }

  const handleTitleEdit = () => {
    setIsEditingTitle(true);
  };

  const handleTitleSave = async () => {
    if (updateAgent && title.trim() !== agent.title) {
      await updateAgent({ title: title.trim() });
    }
    setIsEditingTitle(false);
  };

  // Get initial letter for avatar fallback
  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !updateAgent) return;

    // Check file type
    const fileExt = file.name.split('.').pop();
    const allowedTypes = ['jpg', 'jpeg', 'png', 'gif'];
    if (!allowedTypes.includes(fileExt?.toLowerCase() || '')) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: "Please upload a jpg, jpeg, png, or gif file.",
      });
      return;
    }

    // Check file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: "Please upload a file smaller than 2MB.",
      });
      return;
    }

    setIsUploadingAvatar(true);

    try {
      // Generate a unique filename to avoid collisions
      const fileName = `agent-${agent.id}-${Date.now()}.${fileExt}`;
      
      // Upload directly to the agent_files bucket
      const { data, error } = await supabase.storage
        .from('agent_files')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from('agent_files')
        .getPublicUrl(fileName);

      // Update agent with new avatar URL
      const newAvatarUrl = publicUrlData.publicUrl;
      await updateAgent({ avatar_url: newAvatarUrl });
      
      toast({
        title: "Avatar updated",
        description: "Your agent's avatar has been updated successfully.",
      });
    } catch (error: any) {
      console.error("Storage error:", error);
      toast({
        variant: "destructive",
        title: "Failed to upload avatar",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSelectFromLibrary = async (url: string) => {
    if (!updateAgent) return;
    
    try {
      await updateAgent({ avatar_url: url });
      
      toast({
        title: "Avatar updated",
        description: "Your agent's avatar has been updated from the library.",
      });
    } catch (error: any) {
      console.error("Error updating avatar:", error);
      toast({
        variant: "destructive",
        title: "Failed to update avatar",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  return (
    <header className="app-header pb-0">
      <div className="flex flex-col gap-3">
        {/* Back button with label */}
        <Button 
          variant="ghost" 
          size="sm" 
          className="p-0 text-[#8E9196] w-fit flex items-center gap-1.5 mb-1" 
          onClick={() => navigate('/agents')}
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm font-normal">Back</span>
        </Button>
        
        {/* Title and actions row with avatar - modified to center title */}
        <div className="flex items-center justify-between">
          <div className="flex-1 flex items-center">
            {/* Avatar with popover menu */}
            <Popover>
              <PopoverTrigger asChild>
                <div className="cursor-pointer relative">
                  <Avatar className="h-10 w-10 border hover:ring-2 hover:ring-primary/20 transition-all">
                    {agent.avatar_url ? (
                      <AvatarImage src={agent.avatar_url} alt={agent.title} />
                    ) : (
                      <AvatarFallback>
                        {getInitials(agent.title)}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  {isUploadingAvatar && (
                    <div className="absolute inset-0 bg-black/20 rounded-full flex items-center justify-center">
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  )}
                </div>
              </PopoverTrigger>
              <PopoverContent className="w-56 bg-white" align="start">
                <div className="flex flex-col gap-2">
                  <h4 className="text-sm font-medium">Agent Image</h4>
                  <div className="flex flex-col gap-2">
                    <label className="flex items-center gap-2 p-2 hover:bg-muted rounded cursor-pointer">
                      <Upload className="h-4 w-4" />
                      <span className="text-sm">Upload image</span>
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        disabled={isUploadingAvatar}
                      />
                    </label>
                    
                    <ImageLibraryPicker
                      onSelectImage={handleSelectFromLibrary}
                      imageType="avatar"
                      selectedImage={agent.avatar_url}
                      triggerButton={
                        <button className="flex items-center gap-2 p-2 w-full text-left hover:bg-muted rounded">
                          <Image className="h-4 w-4" />
                          <span className="text-sm">Select from library</span>
                        </button>
                      }
                    />
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          
          {/* Title - centered with flex-grow and text-center */}
          <div className="flex-grow text-center">
            {isEditingTitle ? (
              <div className="flex items-center justify-center">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="text-xl font-semibold h-auto py-1 mr-2 max-w-xs"
                  autoFocus
                  onBlur={handleTitleSave}
                  onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
                />
                <Button size="sm" onClick={handleTitleSave}>
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <h1 
                className="app-header-title flex items-center justify-center group cursor-pointer mb-0"
                onClick={handleTitleEdit}
              >
                {agent.title}
                <Edit className="h-4 w-4 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h1>
            )}
          </div>
          
          {/* Actions - right aligned */}
          <div className="flex-1 flex justify-end">
            {actions && (
              <div className="app-header-actions">
                {actions}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Tabs with proper spacing */}
      {children && (
        <div className="app-header-tabs mt-6 mb-0 pb-0">
          {children}
        </div>
      )}
      
      <div className="app-header-divider mt-0 mb-0"></div>
    </header>
  );
};

export default AgentDetailHeader;
