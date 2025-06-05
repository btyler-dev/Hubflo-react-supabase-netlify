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
import { Slider } from "@/components/ui/slider";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Zap, ShieldCheck } from "lucide-react";
import SectionHeader from "../shared/SectionHeader";

interface AgentPersonalityTabProps {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
}

// Create schemas
const creativitySchema = z.object({
  ai_temperature: z.number().min(0).max(2).default(0.15),
});

const restrictionsSchema = z.object({
  restrictions: z.string().optional(),
});

type CreativityFormValues = z.infer<typeof creativitySchema>;
type RestrictionsFormValues = z.infer<typeof restrictionsSchema>;

const AgentPersonalityTab = ({
  agent,
  updateAgent,
}: AgentPersonalityTabProps) => {
  const [initialFormValues, setInitialFormValues] = useState<any | null>({
    ai_temperature: agent.ai_temperature ?? 0.15,
    restrictions: agent.restrictions || "",
  });

  const creativityForm = useForm<CreativityFormValues>({
    resolver: zodResolver(creativitySchema),
    defaultValues: {
      ai_temperature: agent.ai_temperature ?? 0.15,
    },
  });

  const restrictionsForm = useForm<RestrictionsFormValues>({
    resolver: zodResolver(restrictionsSchema),
    defaultValues: {
      restrictions: agent.restrictions || "",
    },
  });

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      if (!initialFormValues) return;
      const creativityData = creativityForm.getValues();
      const restrictionsData = restrictionsForm.getValues();
      const data = { ...creativityData, ...restrictionsData };

      return await updateAgent(data);
    },
    successMessage: "Personality settings saved automatically",
    errorMessage: "Failed to auto-save personality settings",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    if (!initialFormValues) return;

    const handleChange = () => {
      const emailData = creativityForm.getValues();
      const webhookData = restrictionsForm.getValues();
      const currentValues = {
        ...emailData,
        ...webhookData,
      };
      const hasChanges = Object.keys(currentValues).some(
        (key) => currentValues[key] !== initialFormValues[key]
      );
      if (hasChanges) {
        setInitialFormValues(currentValues);
        setDirty();
      }
    };
    const creativitySubscription = creativityForm.watch(handleChange);
    const restrictionsSubscription = restrictionsForm.watch(handleChange);
    return () => {
      creativitySubscription.unsubscribe();
      restrictionsSubscription.unsubscribe();
    };
  }, [creativityForm, restrictionsForm, setDirty, initialFormValues]);

  return (
    <div className="w-full space-y-6">
      {/* Creativity Level Section */}
      <Card className="border rounded-2xl">
        <CardContent className="p-5">
          <SectionHeader
            icon={<Zap className="h-5 w-5" />}
            title="Creativity Level"
          />

          <Form {...creativityForm}>
            <form className="space-y-4">
              <FormField
                control={creativityForm.control}
                name="ai_temperature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Response Creativity
                    </FormLabel>
                    <FormControl>
                      <div className="space-y-4">
                        <Slider
                          min={0}
                          max={2}
                          step={0.05}
                          value={[field.value]}
                          onValueChange={(value) => field.onChange(value[0])}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>Precise & Consistent</span>
                          <span className="font-medium">
                            {field.value.toFixed(2)}
                          </span>
                          <span>Creative & Spontaneous</span>
                        </div>
                      </div>
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-2">
                      Lower values make responses more predictable and focused.
                      Higher values encourage more creative and varied
                      responses.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Restrictions Section */}
      <Card className="border rounded-2xl">
        <CardContent className="p-5">
          <SectionHeader
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Restrictions"
          />

          <Form {...restrictionsForm}>
            <form className="space-y-4">
              <FormField
                control={restrictionsForm.control}
                name="restrictions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-normal text-gray-700">
                      Restrictions
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter restrictions for your agent"
                        className="min-h-24 focus:border-[#060520] focus:ring-1 focus:ring-[#060520]"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-2">
                      Define topics or behaviors your agent should avoid.
                    </p>
                    <FormMessage className="text-sm text-[#666]" />
                  </FormItem>
                )}
              />
            </form>
          </Form>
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

export default AgentPersonalityTab;
