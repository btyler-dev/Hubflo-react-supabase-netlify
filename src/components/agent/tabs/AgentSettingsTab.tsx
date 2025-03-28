
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save } from "lucide-react";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const contactInfoSchema = z.object({
  email: z.string().email("Please enter a valid email").optional().or(z.literal('')),
  phone: z.string().optional(),
  website: z.string().url("Please enter a valid URL").optional().or(z.literal('')),
});

const basicSettingsSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  notification_email: z.string().email("Please enter a valid email").optional().or(z.literal('')),
});

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const [isSavingBasic, setIsSavingBasic] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);
  
  const basicForm = useForm<z.infer<typeof basicSettingsSchema>>({
    resolver: zodResolver(basicSettingsSchema),
    defaultValues: {
      title: agent.title || "",
      description: agent.description || "",
      notification_email: agent.notification_email || "",
    },
  });
  
  const contactForm = useForm<z.infer<typeof contactInfoSchema>>({
    resolver: zodResolver(contactInfoSchema),
    defaultValues: {
      email: agent.contact_info?.email || "",
      phone: agent.contact_info?.phone || "",
      website: agent.contact_info?.website || "",
    },
  });
  
  const handleSaveBasicSettings = async (data: z.infer<typeof basicSettingsSchema>) => {
    setIsSavingBasic(true);
    await updateAgent(data);
    setIsSavingBasic(false);
  };
  
  const handleSaveContactInfo = async (data: z.infer<typeof contactInfoSchema>) => {
    setIsSavingContact(true);
    await updateAgent({ contact_info: data });
    setIsSavingContact(false);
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
      
      <Card>
        <CardHeader>
          <CardTitle>Contact Information</CardTitle>
          <CardDescription>
            Manage the contact details shared with users of your agent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...contactForm}>
            <form onSubmit={contactForm.handleSubmit(handleSaveContactInfo)} className="space-y-4">
              <FormField
                control={contactForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="Public contact email"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={contactForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Public phone number"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={contactForm.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Your website URL"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end">
                <Button type="submit" disabled={isSavingContact}>
                  {isSavingContact && (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
                  )}
                  <Save className="h-4 w-4 mr-2" />
                  Save Contact Info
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
