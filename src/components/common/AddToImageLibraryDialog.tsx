
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { addImageToLibrary } from "@/utils/imageUploadUtils";
import { Plus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface AddToImageLibraryDialogProps {
  onImageAdded?: (url: string) => void;
  allowedTypes?: Array<"avatar" | "banner">;
}

const AddToImageLibraryDialog = ({ 
  onImageAdded,
  allowedTypes = ["avatar", "banner"]
}: AddToImageLibraryDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<"avatar" | "banner">(
    allowedTypes.includes("avatar") ? "avatar" : "banner"
  );
  const { toast } = useToast();
  const { organization } = useAuth();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !organization?.id) return;

    setIsUploading(true);
    
    try {
      const imageUrl = await addImageToLibrary(file, activeTab, organization.id);
      
      toast({
        title: "Image added to library",
        description: `The image has been added to the ${activeTab} library`,
      });
      
      if (onImageAdded) {
        onImageAdded(imageUrl);
      }
      
      setIsOpen(false);
    } catch (error: any) {
      console.error("Error adding image to library:", error);
      toast({
        variant: "destructive",
        title: "Failed to add image",
        description: error.message || "An unexpected error occurred",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add to Library
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Image to Library</DialogTitle>
        </DialogHeader>
        
        {!organization?.id ? (
          <div className="p-4 text-center text-muted-foreground">
            You need to be part of an organization to add images to the library.
          </div>
        ) : allowedTypes.length > 1 ? (
          <Tabs 
            defaultValue={activeTab} 
            onValueChange={(value) => setActiveTab(value as "avatar" | "banner")}
          >
            <TabsList className="grid grid-cols-2 mb-4">
              {allowedTypes.includes("avatar") && (
                <TabsTrigger value="avatar">Avatar</TabsTrigger>
              )}
              {allowedTypes.includes("banner") && (
                <TabsTrigger value="banner">Banner</TabsTrigger>
              )}
            </TabsList>
            
            <div className="p-4 border rounded-md bg-muted/20">
              <div className="text-sm mb-4">
                {activeTab === "avatar" ? (
                  <p>Upload a square image for avatar (recommended size: 256×256 pixels)</p>
                ) : (
                  <p>Upload a banner image (recommended size: 1200×400 pixels)</p>
                )}
              </div>
              
              <div className="flex justify-center">
                <label className="cursor-pointer">
                  <div className="border-2 border-dashed rounded-md p-8 flex flex-col items-center justify-center">
                    <Plus className="h-8 w-8 mb-2 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {isUploading ? "Uploading..." : "Click to select an image"}
                    </span>
                  </div>
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={isUploading}
                  />
                </label>
              </div>
            </div>
          </Tabs>
        ) : (
          <div className="p-4 border rounded-md bg-muted/20">
            <div className="text-sm mb-4">
              {activeTab === "avatar" ? (
                <p>Upload a square image for avatar (recommended size: 256×256 pixels)</p>
              ) : (
                <p>Upload a banner image (recommended size: 1200×400 pixels)</p>
              )}
            </div>
            
            <div className="flex justify-center">
              <label className="cursor-pointer">
                <div className="border-2 border-dashed rounded-md p-8 flex flex-col items-center justify-center">
                  <Plus className="h-8 w-8 mb-2 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {isUploading ? "Uploading..." : "Click to select an image"}
                  </span>
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={isUploading}
                />
              </label>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AddToImageLibraryDialog;
