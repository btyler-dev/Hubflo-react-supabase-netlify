import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ColorPicker } from "./ColorPicker";
import ImageUpload from "@/components/common/ImageUpload";
import { Tables } from "@/types/database.types";
import { updateOrganization } from "@/services/organizations";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import ChatBackgroundSelector from "./ChatBackgroundSelector";
import { updateOrganizationChatBackground } from "@/services/organization";

interface AppearanceFormProps {
  organization: Tables<"organizations">;
  onUpdate: () => void;
}

export default function AppearanceForm({
  organization,
  onUpdate,
}: AppearanceFormProps) {
  const [formData, setFormData] = useState({
    name: organization.name || "",
    brand_color: organization.brand_color || "#3b82f6",
    logo_url: organization.logo_url || null,
    banner_url: organization.banner_url || null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { session } = useAuth();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleColorChange = (color: string) => {
    setFormData((prev) => ({ ...prev, brand_color: color }));
  };

  const handleLogoUpload = async (file: File) => {
    if (!session?.user?.id) return;

    try {
      // Generate unique file path
      const fileExt = file.name.split(".").pop();
      const fileName = `${organization.id}_logo_${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `organizations/${organization.id}/${fileName}`;

      // Upload file to Supabase Storage
      const { data, error } = await supabase.storage
        .from("image_library")
        .upload(`organization_assets/${filePath}`, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (error) {
        throw error;
      }

      // Get public URL
      const { data: urlData } = await supabase.storage
        .from("image_library")
        .getPublicUrl(`organization_assets/${filePath}`);

      setFormData((prev) => ({ ...prev, logo_url: urlData.publicUrl }));
    } catch (error) {
      console.error("Error uploading logo:", error);
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: "There was an error uploading your logo. Please try again.",
      });
    }
  };

  const handleBannerUpload = async (file: File) => {
    if (!session?.user?.id) return;

    try {
      // Generate unique file path
      const fileExt = file.name.split(".").pop();
      const fileName = `${organization.id}_banner_${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `organizations/${organization.id}/${fileName}`;

      // Upload file to Supabase Storage
      const { data, error } = await supabase.storage
        .from("image_library")
        .upload(`organization_assets/${filePath}`, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (error) {
        throw error;
      }

      // Get public URL
      const { data: urlData } = await supabase.storage
        .from("image_library")
        .getPublicUrl(`organization_assets/${filePath}`);

      setFormData((prev) => ({ ...prev, banner_url: urlData.publicUrl }));
    } catch (error) {
      console.error("Error uploading banner:", error);
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: "There was an error uploading your banner. Please try again.",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await updateOrganization(organization.id, {
        name: formData.name,
        agent_url: formData.name,
        brand_color: formData.brand_color,
        logo_url: formData.logo_url,
        banner_url: formData.banner_url,
      });

      onUpdate();
      toast({
        title: "Settings saved",
        description: "Your appearance settings have been updated successfully.",
      });
    } catch (error) {
      console.error("Error updating appearance:", error);
      toast({
        variant: "destructive",
        title: "Save failed",
        description: "There was an error saving your settings. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChatBackgroundChange = async (background: string) => {
    try {
      await updateOrganizationChatBackground(organization.id, background);
      onUpdate();
      return Promise.resolve();
    } catch (error) {
      console.error("Error updating chat background:", error);
      return Promise.reject(error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 pb-10">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Organization Name</Label>
          <Input
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="brand_color">Brand Color</Label>
          <ColorPicker
            color={formData.brand_color}
            onChange={handleColorChange}
          />
          <p className="text-sm text-muted-foreground mt-2">
            This color will be used for buttons, links, and accents throughout the platform.
          </p>
        </div>

        <Separator className="my-6" />

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Logos & Images</h3>

          <div className="space-y-2">
            <Label>Logo</Label>
            <ImageUpload
              onFileSelect={handleLogoUpload}
              previewUrl={formData.logo_url}
              maxSize={2}
              className="h-40 w-40 rounded-full overflow-hidden"
            />
            <p className="text-sm text-muted-foreground">
              Recommended size: 512x512px. Max file size: 2MB.
            </p>
          </div>

          <div className="space-y-2 pt-4">
            <Label>Banner Image</Label>
            <ImageUpload
              onFileSelect={handleBannerUpload}
              previewUrl={formData.banner_url}
              maxSize={5}
              className="h-32 w-full"
              aspectRatio="3:1"
            />
            <p className="text-sm text-muted-foreground">
              Recommended size: 1200x400px. Max file size: 5MB.
            </p>
          </div>
        </div>

        <Separator className="my-6" />

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Chat Appearance</h3>
          
          <div className="space-y-2">
            <Label>Chat Background</Label>
            <ChatBackgroundSelector
              organizationId={organization.id}
              currentBackground={organization.chat_background || 'default'}
              onBackgroundChange={handleChatBackgroundChange}
            />
          </div>
        </div>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save Changes"}
      </Button>
    </form>
  );
} 