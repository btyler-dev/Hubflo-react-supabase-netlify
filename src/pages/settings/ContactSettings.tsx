
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Mail, Phone, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";

const contactSchema = z.object({
  contact_email: z.string().email("Invalid email").optional().or(z.literal("")),
  contact_phone: z.string().optional(),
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
      scheduling_link: organization?.contact_info?.scheduling_link || "",
    },
  });

  // Update form values when organization data changes
  useEffect(() => {
    if (organization) {
      form.reset({
        contact_email: organization.contact_info?.email || "",
        contact_phone: organization.contact_info?.phone || "",
        scheduling_link: organization.contact_info?.scheduling_link || "",
      });
    }
  }, [organization, form]);

  const saveChanges = async (data: FormValues): Promise<boolean> => {
    if (!organization?.id) return false;
    
    try {
      // Prepare contact info
      const contact_info = {
        email: data.contact_email || null,
        phone: data.contact_phone || null,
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
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update contact information",
        description: error.message || "An unexpected error occurred.",
      });
      return false;
    }
  };

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const values = form.getValues();
      return await saveChanges(values);
    },
    successMessage: "Contact information saved automatically",
    errorMessage: "Failed to auto-save contact information",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    const subscription = form.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [form, setDirty]);

  return (
    <div>
      <Form {...form}>
        <form className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl md:text-2xl font-semibold text-gray-800">Contact Details</CardTitle>
              <CardDescription>
                Provide contact details for your organization that will be used by your agents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="contact_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-700">Business Email</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="contact@example.com" 
                          type="email"
                          className="pl-10"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading || isSaving} 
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
                    <FormLabel className="text-base font-medium text-gray-700">Business Phone</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="+1 (555) 123-4567" 
                          className="pl-10"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading || isSaving} 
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
                    <FormLabel className="text-base font-medium text-gray-700">Scheduling Link</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="https://calendly.com/yourusername" 
                          className="pl-10"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading || isSaving} 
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
          
          {isSaving && (
            <div className="flex justify-end">
              <span className="text-sm text-muted-foreground">
                Auto-saving...
              </span>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
};

export default ContactSettings;
