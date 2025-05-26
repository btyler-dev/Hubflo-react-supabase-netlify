import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Upload, Image } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import ImageLibraryPicker from "@/components/common/ImageLibraryPicker";

interface AgentAvatarUploadProps {
  agent: any;
  avatarUrl: string | null;
  setAvatarUrl: (url: string) => void;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
}

const AgentAvatarUpload = ({ 
  agent, 
  avatarUrl, 
  setAvatarUrl, 
  updateAgent 
}: AgentAvatarUploadProps) => {
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const { toast } = useToast();

  // Get initial letter for avatar fallback
  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
      const updated = await updateAgent({ avatar_url: newAvatarUrl });

      if (updated) {
        setAvatarUrl(newAvatarUrl);
        toast({
          title: "Avatar updated",
          description: "Your agent's avatar has been updated successfully.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Failed to update avatar",
          description: "Avatar was uploaded but failed to save to agent. Please try again.",
        });
      }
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
    try {
      const updated = await updateAgent({ avatar_url: url });
      
      if (updated) {
        setAvatarUrl(url);
        toast({
          title: "Avatar updated",
          description: "Your agent's avatar has been updated from the library.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Failed to update avatar",
          description: "Failed to update agent avatar. Please try again.",
        });
      }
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
    <div className="flex items-center space-x-4 mb-6">
      <div className="relative">
        <Avatar className="h-20 w-20">
          {avatarUrl ? (
            <AvatarImage src={avatarUrl} alt={agent.agent_name || agent.title} />
          ) : (
            <AvatarFallback className="text-xl">
              {getInitials(agent.agent_name || agent.title)}
            </AvatarFallback>
          )}
        </Avatar>
        <div className="absolute -bottom-2 -right-2 flex space-x-1">
          <label 
            htmlFor="avatar-upload" 
            className="bg-primary text-primary-foreground p-1 rounded-full cursor-pointer hover:bg-primary/90 transition-colors"
          >
            <Upload className="h-4 w-4" />
            <span className="sr-only">Upload avatar</span>
          </label>
          <input 
            id="avatar-upload" 
            type="file" 
            className="hidden" 
            accept="image/*"
            onChange={handleAvatarUpload}
            disabled={isUploadingAvatar}
          />
          
          <ImageLibraryPicker
            onSelectImage={handleSelectFromLibrary}
            imageType="avatar"
            selectedImage={avatarUrl || undefined}
            triggerButton={
              <button className="bg-primary text-primary-foreground p-1 rounded-full cursor-pointer hover:bg-primary/90 transition-colors">
                <Image className="h-4 w-4" />
              </button>
            }
          />
        </div>
      </div>
      <div>
        <h3 className="font-medium">Agent Avatar</h3>
        <p className="text-sm text-muted-foreground">
          Upload an image or select from the library to represent your agent.
        </p>
        {isUploadingAvatar && (
          <div className="text-sm text-muted-foreground mt-1">
            Uploading...
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentAvatarUpload;
