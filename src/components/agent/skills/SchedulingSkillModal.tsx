import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SchedulingSkillModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialValues: SchedulingSkillConfig | null;
  onSave: (config: SchedulingSkillConfig) => Promise<boolean>;
}

export interface SchedulingSkillConfig {
  enabled: boolean;
  scheduling_link: string;
  before_scheduling?: string;
  after_scheduling?: string;
  terminology: string;
}

const schedulingSchema = z.object({
  scheduling_link: z.string().url("Must be a valid URL").min(1, "Scheduling link is required"),
  before_scheduling: z.string().optional(),
  after_scheduling: z.string().optional(),
  terminology: z.string(),
});

type FormValues = Omit<SchedulingSkillConfig, 'enabled'>;

const SchedulingSkillModal = ({
  isOpen,
  onClose,
  initialValues,
  onSave,
}: SchedulingSkillModalProps) => {
  const [isSaving, setIsSaving] = useState(false);

  const defaultValues: FormValues = {
    scheduling_link: initialValues?.scheduling_link || "",
    before_scheduling: initialValues?.before_scheduling || "",
    after_scheduling: initialValues?.after_scheduling || "",
    terminology: initialValues?.terminology || "call",
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(schedulingSchema),
    defaultValues,
  });

  // Update form when initialValues change
  useEffect(() => {
    if (initialValues) {
      form.reset({
        scheduling_link: initialValues.scheduling_link || "",
        before_scheduling: initialValues.before_scheduling || "",
        after_scheduling: initialValues.after_scheduling || "",
        terminology: initialValues.terminology || "call",
      });
    } else {
      form.reset(defaultValues);
    }
  }, [initialValues, form, defaultValues]);

  const onSubmit = async (data: FormValues) => {
    setIsSaving(true);
    try {
      // Preserve the enabled state from initialValues or default to true if configuring for the first time
      const configToSave: SchedulingSkillConfig = {
        ...data,
        enabled: initialValues?.enabled ?? true
      };
      
      const success = await onSave(configToSave);
      if (success) {
        toast.success("Scheduling settings saved successfully");
        onClose();
      } else {
        toast.error("Failed to save scheduling settings");
      }
    } catch (error) {
      console.error("Error saving scheduling configuration:", error);
      toast.error("An error occurred while saving configuration");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[550px] bg-white">
        <DialogHeader>
          <DialogTitle>Configure Scheduling Settings</DialogTitle>
          <DialogDescription>
            Connect your calendar service to let your agent schedule appointments
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="scheduling_link"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Scheduling Link (Required)</FormLabel>
                  <FormDescription>
                    Your public calendar link from Calendly, Cal.com, or similar services. The agent will display this calendar directly within the chat conversation, with visitor email and name automatically pre-filled.
                  </FormDescription>
                  <FormControl>
                    <Input
                      placeholder="https://calendly.com/yourusername"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium mb-4">Advanced Options</h3>

              <FormField
                control={form.control}
                name="before_scheduling"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Before Scheduling (Optional)</FormLabel>
                    <FormDescription>
                      Instructions for what the agent should check or ask before displaying the calendar to the user
                    </FormDescription>
                    <FormControl>
                      <Textarea
                        placeholder="Check if they are an existing client before displaying the calendar"
                        className="min-h-[80px] resize-y"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="after_scheduling"
                render={({ field }) => (
                  <FormItem className="mt-4">
                    <FormLabel>After Scheduling (Optional)</FormLabel>
                    <FormDescription>
                      Instructions for what the agent should say after the user completes scheduling
                    </FormDescription>
                    <FormControl>
                      <Textarea
                        placeholder="Remind them to accept the calendar invite"
                        className="min-h-[80px] resize-y"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="terminology"
                render={({ field }) => (
                  <FormItem className="mt-4">
                    <FormLabel>Terminology</FormLabel>
                    <FormDescription>
                      How the agent should refer to calendar events when talking to users
                    </FormDescription>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a term" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="call">Call</SelectItem>
                        <SelectItem value="meeting">Meeting</SelectItem>
                        <SelectItem value="appointment">Appointment</SelectItem>
                        <SelectItem value="session">Session</SelectItem>
                        <SelectItem value="consultation">Consultation</SelectItem>
                        <SelectItem value="interview">Interview</SelectItem>
                        <SelectItem value="demo">Demo</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Settings"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default SchedulingSkillModal; 