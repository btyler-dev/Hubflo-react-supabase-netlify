import { useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Rule } from "@/pages/RulesList";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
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
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface CreateRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  rule: Rule | null;
  agentId?: string;
  onRuleCreated: (rule: Rule) => void;
  onRuleUpdated: (rule: Rule) => void;
}

const ruleSchema = z.object({
  when_condition: z.string().min(5, "When condition must be at least 5 characters"),
  then_action: z.string().min(5, "Then action must be at least 5 characters"),
});

type FormValues = z.infer<typeof ruleSchema>;

const CreateRuleModal = ({ 
  isOpen, 
  onClose, 
  rule, 
  agentId,
  onRuleCreated, 
  onRuleUpdated 
}: CreateRuleModalProps) => {
  const { organization } = useAuth();
  const { toast } = useToast();
  const isEditing = !!rule;

  const form = useForm<FormValues>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      when_condition: "",
      then_action: "",
    },
  });

  // Reset form and load rule data when modal opens or rule changes
  useEffect(() => {
    if (isOpen) {
      if (rule) {
        form.reset({
          when_condition: rule.when_condition,
          then_action: rule.then_action,
        });
      } else {
        form.reset({
          when_condition: "",
          then_action: "",
        });
      }
    }
  }, [isOpen, rule, form]);

  const onSubmit = async (data: FormValues) => {
    if ((!organization?.id && !agentId) || (isEditing && !rule)) return;

    try {
      if (isEditing && rule) {
        // Update existing rule
        const { data: updatedRuleData, error } = await supabase
          .from("rules")
          .update({
            when_condition: data.when_condition,
            then_action: data.then_action,
          })
          .eq("id", rule.id)
          .select("*")
          .single();

        if (error) throw error;
        
        toast({
          title: "Rule updated",
          description: "The rule has been successfully updated.",
        });
        
        onRuleUpdated(updatedRuleData as Rule);
      } else {
        // Create new rule with agent_id if provided
        const insertData = {
          when_condition: data.when_condition,
          then_action: data.then_action,
          organization_id: organization?.id,
          ...(agentId && { agent_id: agentId })
        };
        
        const { data: newRuleData, error } = await supabase
          .from("rules")
          .insert(insertData)
          .select("*")
          .single();

        if (error) throw error;
        
        toast({
          title: "Rule created",
          description: "The rule has been successfully created.",
        });
        
        onRuleCreated(newRuleData as Rule);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: `Error ${isEditing ? "updating" : "creating"} rule`,
        description: error.message || "An unexpected error occurred",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] bg-white">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Rule" : "Create Rule"}</DialogTitle>
          <DialogDescription>
            Define rules to customize your AI agent's behavior
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="when_condition"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>When</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="When the user asks about pricing..."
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
              name="then_action"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Then</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Then provide the current pricing information..."
                      className="min-h-[80px] resize-y"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {isEditing ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateRuleModal;
