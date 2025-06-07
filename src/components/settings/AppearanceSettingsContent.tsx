import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Upload, Image, Palette } from "lucide-react";
import BrandColorSelector from "@/components/settings/BrandColorSelector";
import ChatBackgroundSelector from "@/components/settings/ChatBackgroundSelector";
import { updateOrganizationChatBackground } from "@/services/organization";
import SettingsContentWrapper, { SettingsBlock } from "./SettingsContentWrapper";

const AppearanceSettingsContent = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState<'logo' | 'banner' | null>(null);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  // Handle file uploads for logo and banner
  const handleFileUpload = async (fileType: 'logo' | 'banner', file: File) => {
    if (!organization?.id) {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: "Organization ID not found. Please refresh the page and try again.",
      });
      return;
    }
    
    setIsUploading(fileType);
    
    try {
      // Validate the file
      const maxSize = 6; // 6MB max for all files
      
      // Validate file type with specific MIME types
      const allowedTypes = [
        'image/jpeg', 
        'image/jpg', 
        'image/png', 
        'image/gif', 
        'image/svg+xml', 
        'image/webp'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        throw new Error('Invalid file type. Please upload JPG, PNG, GIF, SVG, or WebP images.');
      }
      
      if (file.size > maxSize * 1024 * 1024) {
        throw new Error(`File size exceeds ${maxSize}MB limit.`);
      }
      
      // Upload the file to storage with safe file extension handling
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      const validExtensions = ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'];
      const safeExtension = fileExt && validExtensions.includes(fileExt) ? fileExt : 'jpg';
      const fileName = `${organization.id}-${fileType}-${Date.now()}.${safeExtension}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('organization_logos')
        .upload(fileName, file, {
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        throw new Error(`Error uploading image: ${uploadError.message}`);
      }

      // Get the public URL
      const { data: publicUrlData } = supabase.storage
        .from('organization_logos')
        .getPublicUrl(fileName);

      if (!publicUrlData || !publicUrlData.publicUrl) {
        throw new Error("Failed to get public URL for uploaded file");
      }

      const fileUrl = publicUrlData.publicUrl;
      
      // Update the organization with the new URL
      const updateData = fileType === 'logo' 
        ? { logo_url: fileUrl } 
        : { banner_url: fileUrl };
        
      const { error: updateError } = await supabase
        .from("organizations")
        .update(updateData)
        .eq("id", organization.id);

      if (updateError) {
        console.error("Organization update error:", updateError);
        throw new Error(`Error updating organization: ${updateError.message}`);
      }
      
      // Refresh the profile to get the updated organization data
      await refreshProfile();
      
      toast({
        title: `${fileType.charAt(0).toUpperCase() + fileType.slice(1)} updated`,
        description: `Your ${fileType} has been uploaded successfully.`,
      });
    } catch (error: any) {
      console.error(`${fileType} upload error:`, error);
      toast({
        variant: "destructive",
        title: `Failed to upload ${fileType}`,
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsUploading(null);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      handleFileUpload('logo', file);
    }
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      handleFileUpload('banner', file);
    }
  };

  const handleChatBackgroundChange = async (background: string) => {
    if (!organization?.id) return;
    try {
      await updateOrganizationChatBackground(organization.id, background);
      await refreshProfile();
      toast({
        title: "Background updated",
        description: "Chat background has been updated successfully.",
      });
    } catch (error: any) {
      console.error("Error updating chat background:", error);
      toast({
        variant: "destructive",
        title: "Failed to update background",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  const handleBrandColorChange = async (color: string) => {
    if (!organization?.id) return;
    
    try {
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          brand_color: color || null,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();
      
      toast({
        title: "Brand color updated",
        description: "Your brand color has been updated successfully.",
      });
    } catch (error: any) {
      console.error("Error updating brand color:", error);
      toast({
        variant: "destructive",
        title: "Failed to update brand color",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  return (
    <SettingsContentWrapper 
      title="Chat Appearance" 
      description="Customize your organization's visual identity and branding"
    >
      {/* Brand Assets */}
      <SettingsBlock 
        icon={<Image className="h-5 w-5" />}
        title="Brand Assets"
        iconBgColor="bg-blue-100"
        iconTextColor="text-blue-500"
      >
        {/* Logo Upload */}
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700">
              Logo
            </label>
            <p className="text-sm text-gray-600 mt-1">
              Recommended size: 200x80px, max 6MB (PNG, JPG, SVG, WebP)
            </p>
          </div>
          <div className="flex items-center space-x-4">
            {organization?.logo_url ? (
              <div className="flex items-center space-x-4">
                <img
                  src={organization.logo_url}
                  alt="Current logo"
                  className="h-16 w-24 object-contain border rounded-lg bg-gray-50"
                />
              </div>
            ) : (
              <div className="h-16 w-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                <Image className="h-6 w-6 text-gray-400" />
              </div>
            )}
            <label htmlFor="logo-upload" className="cursor-pointer">
              <div className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
                <Upload className="h-4 w-4" />
                <span className="text-sm">
                  {isUploading === 'logo' ? "Uploading..." : "Upload Logo"}
                </span>
              </div>
              <input
                id="logo-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoChange}
                disabled={isUploading === 'logo'}
              />
            </label>
          </div>
        </div>

        {/* Banner Upload */}
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700">
              Banner
            </label>
            <p className="text-sm text-gray-600 mt-1">
              Recommended size: 1200x300px, max 6MB (PNG, JPG, SVG, WebP)
            </p>
          </div>
          <div className="flex items-center space-x-4">
            {organization?.banner_url ? (
              <div className="flex items-center space-x-4">
                <img
                  src={organization.banner_url}
                  alt="Current banner"
                  className="h-16 w-32 object-cover border rounded-lg bg-gray-50"
                />
              </div>
            ) : (
              <div className="h-16 w-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                <Image className="h-6 w-6 text-gray-400" />
              </div>
            )}
            <label htmlFor="banner-upload" className="cursor-pointer">
              <div className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
                <Upload className="h-4 w-4" />
                <span className="text-sm">
                  {isUploading === 'banner' ? "Uploading..." : "Upload Banner"}
                </span>
              </div>
              <input
                id="banner-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleBannerChange}
                disabled={isUploading === 'banner'}
              />
            </label>
          </div>
        </div>
      </SettingsBlock>

      {/* Colors and Branding */}
      <SettingsBlock 
        icon={<Palette className="h-5 w-5" />}
        title="Colors & Branding"
        iconBgColor="bg-purple-100"
        iconTextColor="text-purple-500"
      >
        <p className="text-sm text-gray-600 mb-4">
          Customize colors and branding options
        </p>
        <div className="space-y-6">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-3">Brand Color</label>
            <BrandColorSelector
              value={organization?.brand_color || "#3B82F6"}
              onChange={handleBrandColorChange}
              disabled={isLoading}
            />
            <p className="text-sm text-gray-500 mt-2">
              Used for buttons, links, and accent elements
            </p>
          </div>

          {/* Chat Background */}
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Chat Background
              </label>
              <p className="text-sm text-gray-600 mt-1">
                Choose a background pattern for your chat interfaces
              </p>
            </div>
            <ChatBackgroundSelector
              organizationId={organization?.id || ""}
              currentBackground={organization?.chat_background || "none"}
              onBackgroundChange={handleChatBackgroundChange}
            />
          </div>
        </div>
      </SettingsBlock>
    </SettingsContentWrapper>
  );
};

export default AppearanceSettingsContent; 