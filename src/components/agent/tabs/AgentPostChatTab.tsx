import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
// import { Switch } from "@/components/ui/switch";
import { useAutoSave } from "@/hooks/useAutoSave";
import { MessageCircle, Mail } from "lucide-react";
import SectionHeader from "../shared/SectionHeader";
import { Database } from "@/types/database.types";

interface AgentPostChatTabProps {
  agent: Database["public"]["Tables"]["agents"]["Row"];
  updateAgent: (
    data: Partial<Database["public"]["Tables"]["agents"]["Row"]>
  ) => Promise<boolean>;
}

// Create schemas for different form sections
const emailSchema = z.object({
  notification_email: z.string().optional(),
});

const webhookSchema = z.object({
  notification_webhook_url: z.string().optional(),
});

const thankYouSchema = z.object({
  thank_you_message: z.string().optional(),
});

// const autoCloseSchema = z.object({
//   auto_close_conversations: z.boolean().default(false),
// });

type EmailFormValues = z.infer<typeof emailSchema>;
type WebhookFormValues = z.infer<typeof webhookSchema>;
type ThankYouFormValues = z.infer<typeof thankYouSchema>;
// type AutoCloseFormValues = z.infer<typeof autoCloseSchema>;

const USE_UNIFIED_CHAT = true; // Enable to test new system

const AgentPostChatTab = ({ agent, updateAgent }: AgentPostChatTabProps) => {
  const [initialFormValues, setInitialFormValues] = useState<any | null>({
    notification_email: agent.notification_email || "",
    notification_webhook_url: agent.notification_webhook_url || "",
    thank_you_message: agent.thank_you_message || "",
    // auto_close_conversations: agent.auto_close_conversations || false,
  });

  const emailForm = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: {
      notification_email: agent.notification_email || "",
    },
  });

  const webhookForm = useForm<WebhookFormValues>({
    resolver: zodResolver(webhookSchema),
    defaultValues: {
      notification_webhook_url: agent.notification_webhook_url || "",
    },
  });

  const thankYouForm = useForm<ThankYouFormValues>({
    resolver: zodResolver(thankYouSchema),
    defaultValues: {
      thank_you_message: agent.thank_you_message || "",
    },
  });

  // const autoCloseForm = useForm<AutoCloseFormValues>({
  //   resolver: zodResolver(autoCloseSchema),
  //   defaultValues: {
  //     auto_close_conversations: agent.auto_close_conversations || false,
  //   },
  // });

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      if (!initialFormValues) return;
      const emailData = emailForm.getValues();
      const webhookData = webhookForm.getValues();
      const thankYouData = thankYouForm.getValues();
      // const autoCloseData = autoCloseForm.getValues();

      const data = {
        ...emailData,
        ...webhookData,
        ...thankYouData,
        // ...autoCloseData,
      };

      return await updateAgent(data);
    },
    successMessage: "Post chat settings saved automatically",
    errorMessage: "Failed to auto-save post chat settings",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    if (!initialFormValues) return;
    const handleChange = () => {
      const emailData = emailForm.getValues();
      const webhookData = webhookForm.getValues();
      const thankYouData = thankYouForm.getValues();
      // const autoCloseData = autoCloseForm.getValues();
      const currentValues = {
        ...emailData,
        ...webhookData,
        ...thankYouData,
        // ...autoCloseData,
      };
      const hasChanges = Object.keys(currentValues).some(
        (key) => currentValues[key] !== initialFormValues[key]
      );
      if (hasChanges) {
        setInitialFormValues(currentValues);
        setDirty();
      }
    };
    const emailSubscription = emailForm.watch(handleChange);
    const webhookSubscription = webhookForm.watch(handleChange);
    const thankYouSubscription = thankYouForm.watch(handleChange);
    // const autoCloseSubscription = autoCloseForm.watch(handleChange);
    return () => {
      emailSubscription.unsubscribe();
      webhookSubscription.unsubscribe();
      thankYouSubscription.unsubscribe();
      // autoCloseSubscription.unsubscribe();
    };
  }, [
    emailForm,
    webhookForm,
    thankYouForm,
    // autoCloseForm,
    setDirty,
    initialFormValues,
  ]);

  return (
    <div className="w-full space-y-6">
      {/* Notifications Section */}
      <Card className="border rounded-2xl">
        <CardContent className="p-5">
          <SectionHeader
            icon={<Mail className="h-5 w-5" />}
            title="Notifications"
          />

          <div className="space-y-4">
            <Form {...emailForm}>
              <form className="space-y-4">
                <FormField
                  control={emailForm.control}
                  name="notification_email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Email for Notifications
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter email for notifications"
                          className="focus:border-[#060520] focus:ring-1 focus:ring-[#060520]"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <p className="text-xs text-gray-500 mt-2">
                        Receive email notifications when users interact with
                        your agent.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>

            <Form {...webhookForm}>
              <form className="space-y-4">
                <FormField
                  control={webhookForm.control}
                  name="notification_webhook_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Webhook URL
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://your-domain.com/webhook"
                          className="focus:border-[#060520] focus:ring-1 focus:ring-[#060520]"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <p className="text-xs text-gray-500 mt-2">
                        Send conversation data to your webhook endpoint.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </div>
        </CardContent>
      </Card>

      {/* Conversation Ending Section */}
      <Card className="border rounded-2xl">
        <CardContent className="p-5">
          <SectionHeader
            icon={<MessageCircle className="h-5 w-5" />}
            title="Conversation Ending"
          />

          <div className="space-y-4">
            <Form {...thankYouForm}>
              <form className="space-y-4">
                <FormField
                  control={thankYouForm.control}
                  name="thank_you_message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Thank You Message
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Thank you for your time! Have a great day!"
                          className="min-h-20 focus:border-[#060520] focus:ring-1 focus:ring-[#060520]"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <p className="text-xs text-gray-500 mt-2">
                        Message shown to users when the conversation ends.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>

            {/* <Form {...autoCloseForm}>
              <form className="space-y-4">
                <FormField
                  control={autoCloseForm.control}
                  name="auto_close_conversations"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-200 p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Auto-close Conversations
                        </FormLabel>
                        <p className="text-xs text-gray-500">
                          Automatically close conversations after they end.
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </form>
            </Form> */}
          </div>
        </CardContent>
      </Card>

      {isSaving && (
        <div className="flex items-center justify-end">
          <span className="text-sm text-[#666] flex items-center">
            <div className="h-3 w-3 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Auto-saving...
          </span>
        </div>
      )}
    </div>
  );
};

export default AgentPostChatTab;
