
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Mail, Phone, Link, Calendar } from "lucide-react";
import { LucideGlobe as Globe } from "@/components/ui/globals";
import { useToast } from "@/hooks/use-toast";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const contactSchema = z.object({
  contact_email: z.string().email("Invalid email").optional().or(z.literal("")),
  contact_phone: z.string().optional(),
  contact_website: z.string().url("Invalid URL").optional().or(z.literal("")),
  scheduling_link: z.string().url("Invalid URL").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof contactSchema>;

const ContactSettings = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      contact_email: organization?.contact_info?.email || "",
      contact_phone: organization?.contact_info?.phone || "",
      contact_website: organization?.contact_info?.website || "",
      scheduling_link: organization?.contact_info?.scheduling_link || "",
    },
  });

  // Update form values when organization data changes
  useEffect(() => {
    if (organization) {
      form.reset({
        contact_email: organization.contact_info?.email || "",
        contact_phone: organization.contact_info?.phone || "",
        contact_website: organization.contact_info?.website || "",
        scheduling_link: organization.contact_info?.scheduling_link || "",
      });
    }
  }, [organization, form]);

  const onSubmit = async (data: FormValues) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      // Prepare contact info
      const contact_info = {
        email: data.contact_email || null,
        phone: data.contact_phone || null,
        website: data.contact_website || null,
        scheduling_link: data.scheduling_link || null,
      };

      // Update the organization
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          contact_info
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();

      toast({
        title: "Contact information updated",
        description: "Your organization contact information has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update contact information",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6">Contact Information</h1>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Contact Details</CardTitle>
                <CardDescription>
                  Provide contact details for your organization that will be used by your agents
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="contact_email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Email</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder="contact@example.com" 
                            type="email"
                            className="pl-10"
                            {...field}
                            value={field.value || ''}
                            disabled={isLoading} 
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="contact_phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Phone</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder="+1 (555) 123-4567" 
                            className="pl-10"
                            {...field}
                            value={field.value || ''}
                            disabled={isLoading} 
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="contact_website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder="https://example.com" 
                            className="pl-10"
                            {...field}
                            value={field.value || ''}
                            disabled={isLoading} 
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="scheduling_link"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Scheduling Link</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            placeholder="https://calendly.com/yourusername" 
                            className="pl-10"
                            {...field}
                            value={field.value || ''}
                            disabled={isLoading} 
                          />
                        </div>
                      </FormControl>
                      <p className="text-sm text-muted-foreground mt-1">
                        Calendly or Zoom scheduling link that clients can use to book meetings
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
            
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <span className="flex items-center gap-1">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Saving...
                </span>
              ) : (
                <span>Save Changes</span>
              )}
            </Button>
          </form>
        </Form>
      </div>
    </MainLayout>
  );
};

export default ContactSettings;
