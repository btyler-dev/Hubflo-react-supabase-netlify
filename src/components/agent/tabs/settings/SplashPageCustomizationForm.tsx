import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAutoSave } from "@/hooks/useAutoSave";

/* ───────────────────────────────────────── schema ───────────────────────────────────────── */
const splashPageSchema = z.object({
  splash_page_title: z.string().optional(),
  splash_page_subtitle: z.string().optional(),
  start_button_text: z.string().optional(),
});

type SplashPageFormValues = z.infer<typeof splashPageSchema>;

/* ───────────────────────────────────────── props ───────────────────────────────────────── */
interface SplashPageCustomizationFormProps {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
}

/* ───────────────────────────────────────── component ───────────────────────────────────────── */
const SplashPageCustomizationForm = ({
  agent,
  updateAgent,
}: SplashPageCustomizationFormProps) => {
  /* ---------- form ---------- */
  const splashPageForm = useForm<SplashPageFormValues>({
    resolver: zodResolver(splashPageSchema),
    defaultValues: {
      splash_page_title: agent.splash_page_title || "",
      splash_page_subtitle: agent.splash_page_subtitle || "",
      start_button_text: agent.start_button_text || "",
    },
  });

  /* ---------- autosave ---------- */
  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const data = splashPageForm.getValues();
      return await updateAgent(data);
    },
    successMessage: "Splash page settings saved automatically",
    errorMessage: "Failed to auto-save splash page settings",
  });

  /* ---------- watch for changes ---------- */
  useEffect(() => {
    const subscription = splashPageForm.watch(() => setDirty());
    return () => subscription.unsubscribe();
  }, [splashPageForm, setDirty]);

  /* ──────────────────────────────── render ──────────────────────────────── */
  return (
    <Form {...splashPageForm}>
      <form className="space-y-4">
        {/* Splash Page Title */}
        <FormField
          control={splashPageForm.control}
          name="splash_page_title"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-gray-700">
                Splash Page Title
              </FormLabel>
              <FormControl>
                <Input 
                  placeholder="Hi there" 
                  {...field} 
                />
              </FormControl>
              <FormDescription className="text-xs">
                Default: "Hi there"
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Splash Page Subtitle */}
        <FormField
          control={splashPageForm.control}
          name="splash_page_subtitle"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-gray-700">
                Splash Page Subtitle
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="We just need a few details from you before we start our conversation."
                  {...field}
                />
              </FormControl>
              <FormDescription className="text-xs">
                Default: "We just need a few details from you before we start our conversation."
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Start Button Text */}
        <FormField
          control={splashPageForm.control}
          name="start_button_text"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-gray-700">
                Start Button Text
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="Start"
                  {...field}
                />
              </FormControl>
              <FormDescription className="text-xs">
                Default: "Start"
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Auto‑save indicator */}
        {isSaving && (
          <div className="flex justify-end">
            <span className="text-sm text-muted-foreground">Auto‑saving…</span>
          </div>
        )}
      </form>
    </Form>
  );
};

export default SplashPageCustomizationForm; 