
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const basicSettingsSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  agent_name: z.string().optional(),
  welcome_message: z.string().optional(),
  notification_email: z.string().email("Please enter a valid email").optional().or(z.literal('')),
});

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const [isSavingBasic, setIsSavingBasic] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(agent.avatar_url || null);
  const { toast } = useToast();
  
  const basicForm = useForm<z.infer<typeof basicSettingsSchema>>({
    resolver: zodResolver(basicSettingsSchema),
    defaultValues: {
      title: agent.title || "",
      description: agent.description || "",
      agent_name: agent.agent_name || "",
      welcome_message: agent.welcome_message || "",
      notification_email: agent.notification_email || "",
    },
  });
  
  const handleSaveBasicSettings = async (data: z.infer<typeof basicSettingsSchema>) => {
    setIsSavingBasic(true);
    await updateAgent(data);
    setIsSavingBasic(false);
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

  // Get initial letter for avatar fallback
  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Basic Settings</CardTitle>
          <CardDescription>
            Update your agent's fundamental details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...basicForm}>
            <form onSubmit={basicForm.handleSubmit(handleSaveBasicSettings)} className="space-y-4">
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
                  <label 
                    htmlFor="avatar-upload" 
                    className="absolute -bottom-2 -right-2 bg-primary text-primary-foreground p-1 rounded-full cursor-pointer hover:bg-primary/90 transition-colors"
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
                </div>
                <div>
                  <h3 className="font-medium">Agent Avatar</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload an image to represent your agent (max 2MB).
                  </p>
                  {isUploadingAvatar && (
                    <div className="text-sm text-muted-foreground mt-1">
                      Uploading...
                    </div>
                  )}
                </div>
              </div>

              <FormField
                control={basicForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Agent Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter agent title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={basicForm.control}
                name="agent_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Agent Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter a friendly name for your agent" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={basicForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe your agent's purpose and capabilities"
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={basicForm.control}
                name="welcome_message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Welcome Message</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter a welcome message that will be shown to users when they first interact with your agent"
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={basicForm.control}
                name="notification_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notification Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="Email for agent notifications"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end">
                <Button type="submit" disabled={isSavingBasic}>
                  {isSavingBasic && (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
                  )}
                  <Save className="h-4 w-4 mr-2" />
                  Save Settings
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentSettingsTab;
