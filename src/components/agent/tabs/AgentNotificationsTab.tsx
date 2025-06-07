import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAutoSave } from "@/hooks/useAutoSave";
import { BellRing, Mail, Webhook } from "lucide-react";

const SectionHeader = ({ icon, title }: { icon: React.ReactNode; title: string }) => (
  <div className="flex items-center gap-3 mb-4">
    <div className="p-2 bg-gray-100 rounded-lg">
      {icon}
    </div>
    <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
  </div>
);

// Form validation schema for notifications
const notificationsSchema = z.object({
  notification_email: z.string().email("Please enter a valid email").optional().or(z.literal("")),
  notification_webhook_url: z.string().url("Please enter a valid webhook URL").optional().or(z.literal("")),
});

type NotificationsFormValues = z.infer<typeof notificationsSchema>;

type AgentNotificationsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentNotificationsTab = ({ agent, updateAgent }: AgentNotificationsTabProps) => {
  const [initialFormValues, setInitialFormValues] = useState<NotificationsFormValues | null>({
    notification_email: agent.notification_email || "",
    notification_webhook_url: agent.notification_webhook_url || "",
  });

  const notificationsForm = useForm<NotificationsFormValues>({
    resolver: zodResolver(notificationsSchema),
    defaultValues: {
      notification_email: agent.notification_email || "",
      notification_webhook_url: agent.notification_webhook_url || "",
    },
  });

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      if (!initialFormValues) return;
      const data = notificationsForm.getValues();
      return await updateAgent(data);
    },
    successMessage: "Notification settings saved automatically",
    errorMessage: "Failed to auto-save notification settings",
  });

  // Watch for form changes and mark as dirty
  useEffect(() => {
    const subscription = notificationsForm.watch(() => {
      setDirty(true);
    });
    return () => subscription.unsubscribe();
  }, [notificationsForm, setDirty]);

  // Reset form when agent data changes
  useEffect(() => {
    const newValues = {
      notification_email: agent.notification_email || "",
      notification_webhook_url: agent.notification_webhook_url || "",
    };
    
    setInitialFormValues(newValues);
    notificationsForm.reset(newValues);
  }, [agent, notificationsForm]);

  return (
    <div className="w-full space-y-6">
      {/* Email Notifications Section */}
      <Card className="border rounded-2xl">
        <CardContent className="p-5">
          <SectionHeader
            icon={<Mail className="h-5 w-5" />}
            title="Email Notifications"
          />

          <Form {...notificationsForm}>
            <form className="space-y-4">
              <FormField
                control={notificationsForm.control}
                name="notification_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Email for Notifications
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter email for notifications"
                        type="email"
                        className="focus:border-[#060520] focus:ring-1 focus:ring-[#060520]"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-2">
                      Receive email notifications when users interact with your agent or when conversations are completed.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Webhook Notifications Section */}
      <Card className="border rounded-2xl">
        <CardContent className="p-5">
          <SectionHeader
            icon={<Webhook className="h-5 w-5" />}
            title="Webhook Notifications"
          />

          <Form {...notificationsForm}>
            <form className="space-y-4">
              <FormField
                control={notificationsForm.control}
                name="notification_webhook_url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Webhook URL
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://api.example.com/webhook"
                        type="url"
                        className="focus:border-[#060520] focus:ring-1 focus:ring-[#060520]"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-2">
                      Send webhook notifications to your system when conversations are completed. Your endpoint will receive JSON data about the conversation.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Information Section */}
      <Card className="border rounded-2xl bg-blue-50">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <BellRing className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="text-sm font-medium text-blue-900 mb-2">
                About Notifications
              </h4>
              <div className="text-sm text-blue-800 space-y-2">
                <p>
                  • <strong>Email notifications</strong> include conversation summaries, user information, and form field data
                </p>
                <p>
                  • <strong>Webhook notifications</strong> send structured JSON data to your endpoint in real-time
                </p>
                <p>
                  • Both notification types are triggered when a conversation is completed by the user
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Auto-save indicator */}
      {isSaving && (
        <div className="text-sm text-gray-500 text-center">
          Saving changes...
        </div>
      )}
    </div>
  );
};

export default AgentNotificationsTab; 