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
import { LucideIconByName, IconMap } from "@/components/ui/lucide-icons";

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
  const [isEditingName, setIsEditingName] = useState(false);
  const [name, setName] = useState(agent?.agent_name || "");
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
    // Trim the title and check if it's actually changed
    const trimmedTitle = title.trim();
    if (updateAgent && trimmedTitle !== agent.title && trimmedTitle !== '') {
      try {
        const success = await updateAgent({ title: trimmedTitle });
        if (!success) {
          toast({
            variant: "destructive",
            title: "Update failed",
            description: "Failed to update agent title. Please try again.",
          });
          // Reset to original value on failure
          setTitle(agent.title || '');
        } else {
          toast({
            title: "Title updated",
            description: "Agent title has been updated successfully.",
          });
        }
      } catch (error: any) {
        console.error("Error updating title:", error);
        toast({
          variant: "destructive",
          title: "Update failed",
          description: error.message || "Failed to update agent title.",
        });
        // Reset to original value on error
        setTitle(agent.title || '');
      }
    } else {
      // If no change or empty, reset to original value
      setTitle(agent.title || '');
    }
    setIsEditingTitle(false);
  };

  const handleNameEdit = () => {
    setIsEditingName(true);
  };

  const handleNameSave = async () => {
    // Trim the name and check if it's actually changed
    const trimmedName = name.trim();
    if (updateAgent && trimmedName !== agent.agent_name && trimmedName !== '') {
      try {
        const success = await updateAgent({ agent_name: trimmedName });
        if (!success) {
          toast({
            variant: "destructive",
            title: "Update failed",
            description: "Failed to update agent name. Please try again.",
          });
          // Reset to original value on failure
          setName(agent.agent_name || '');
        } else {
          toast({
            title: "Name updated",
            description: "Agent name has been updated successfully.",
          });
        }
      } catch (error: any) {
        console.error("Error updating name:", error);
        toast({
          variant: "destructive",
          title: "Update failed",
          description: error.message || "Failed to update agent name.",
        });
        // Reset to original value on error
        setName(agent.agent_name || '');
      }
    } else {
      // If no change or empty, reset to original value
      setName(agent.agent_name || '');
    }
    setIsEditingName(false);
  };

  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !updateAgent) return;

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
      const fileName = `agent-${agent.id}-${Date.now()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('agent_files')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      const { data: publicUrlData } = supabase.storage
        .from('agent_files')
        .getPublicUrl(fileName);

      const newAvatarUrl = publicUrlData.publicUrl;
      const success = await updateAgent({ avatar_url: newAvatarUrl });
      
      if (!success) {
        toast({
          variant: "destructive",
          title: "Failed to update avatar",
          description: "Avatar was uploaded but failed to save to agent. Please try again.",
        });
        return;
      }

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
      const success = await updateAgent({ avatar_url: url });
      
      if (!success) {
        toast({
          variant: "destructive",
          title: "Failed to update avatar",
          description: "Failed to update agent avatar. Please try again.",
        });
        return;
      }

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
    <div
      className="fixed top-0 right-0 z-50 bg-white shadow-sm"
      style={{ left: 'var(--sidebar-width)', width: 'calc(100% - var(--sidebar-width))' }}
    >
      {/* Top navbar with back button */}
      <div className="w-full py-3 px-6 border-b border-gray-200 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground font-normal flex items-center gap-1.5"
          onClick={() => navigate('/agents')}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to agents
        </Button>
      </div>

      {/* Main header section with background color */}
      <header className="w-full bg-[#fafbfc] border-b border-gray-200 pt-8 pb-0 px-6 mb-0">
        <div className="w-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <Popover>
                <PopoverTrigger asChild>
                  <div className="cursor-pointer relative">
                    <Avatar className="h-20 w-20 border hover:ring-2 hover:ring-primary/20 transition-all">
                      {agent.avatar_url ? (
                        typeof agent.avatar_url === 'string' && IconMap[agent.avatar_url] ? (
                          <AvatarFallback>
                            <LucideIconByName name={agent.avatar_url} size={32} />
                          </AvatarFallback>
                        ) : (
                          <AvatarImage src={agent.avatar_url} alt={agent.title} />
                        )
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

              <div className="flex flex-col">
                {isEditingName ? (
                  <div className="flex items-center">
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="text-2xl font-semibold h-auto py-1 mr-2"
                      autoFocus
                      placeholder="Choose a name for your agent"
                      onBlur={handleNameSave}
                      onKeyDown={(e) => e.key === 'Enter' && handleNameSave()}
                    />
                    <Button size="sm" onClick={handleNameSave}>
                      <Check className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <h1
                    onClick={handleNameEdit}
                    className="text-2xl font-semibold flex items-center group cursor-pointer mb-1"
                  >
                    {agent.agent_name ? agent.agent_name : <span className="text-gray-400">Agent name</span>}
                    <Edit className="h-5 w-5 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h1>
                )}

                {isEditingTitle ? (
                  <div className="flex items-center">
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="text-sm text-gray-600 h-auto py-1 mr-2"
                      autoFocus
                      onBlur={handleTitleSave}
                      onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
                    />
                    <Button size="sm" onClick={handleTitleSave}>
                      <Check className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div
                    className="text-gray-600 text-sm flex items-center group cursor-pointer"
                    onClick={handleTitleEdit}
                  >
                    {agent.title || <span className="text-gray-400">Agent title</span>}
                    <Edit className="h-4 w-4 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                )}
              </div>
            </div>

            {actions && (
              <div className="app-header-actions">
                {actions}
              </div>
            )}
          </div>

          {children && (
            <div className="app-header-tabs mt-4 mb-0 pb-0 w-full">
              {children}
            </div>
          )}
        </div>
      </header>
    </div>
  );
};

export default AgentDetailHeader;
