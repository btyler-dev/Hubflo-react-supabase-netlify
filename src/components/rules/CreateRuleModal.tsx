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
import { Input } from "@/components/ui/input";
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
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  comment: z.string().optional(),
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
      title: "",
      description: "",
      comment: "",
    },
  });

  // Reset form and load rule data when modal opens or rule changes
  useEffect(() => {
    if (isOpen) {
      if (rule) {
        form.reset({
          title: rule.title,
          description: rule.description,
          comment: rule.comment || "",
        });
      } else {
        form.reset({
          title: "",
          description: "",
          comment: "",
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
          .from("behaviors")
          .update({
            title: data.title,
            description: data.description,
            comment: data.comment || null,
          })
          .eq("id", rule.id)
          .select("*")
          .single();

        if (error) throw error;
        
        toast({
          title: "Behavior updated",
          description: "The behavior has been successfully updated.",
        });
        
        onRuleUpdated(updatedRuleData as Rule);
      } else {
        // Create new rule with agent_id if provided
        const insertData = {
          title: data.title,
          description: data.description,
          comment: data.comment || null,
          organization_id: organization?.id,
          ...(agentId && { agent_id: agentId })
        };
        
        const { data: newRuleData, error } = await supabase
          .from("behaviors")
          .insert(insertData)
          .select("*")
          .single();

        if (error) throw error;
        
        toast({
          title: "Behavior created",
          description: "The behavior has been successfully created.",
        });
        
        onRuleCreated(newRuleData as Rule);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: `Error ${isEditing ? "updating" : "creating"} behavior`,
        description: error.message || "An unexpected error occurred",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] bg-white">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Behavior" : "Create Behavior"}</DialogTitle>
          <DialogDescription>
            Define how your AI agent should behave in specific situations
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Be helpful with pricing questions"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="When users ask about pricing, provide clear and detailed information about our service plans..."
                      className="min-h-[100px] resize-y"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="comment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Internal Comment (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Internal notes about this behavior..."
                      className="min-h-[60px] resize-y"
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
