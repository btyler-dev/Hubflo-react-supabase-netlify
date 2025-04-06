
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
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
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

// Define the form schema with Zod
const formFieldSchema = z.object({
  title: z.string().min(1, "Title is required"),
  field_key: z.string().min(1, "Field key is required")
    .regex(/^[a-z0-9_]+$/, "Field key must contain only lowercase letters, numbers, and underscores"),
  is_required: z.boolean().default(false),
});

type FormFieldValues = z.infer<typeof formFieldSchema>;

type FormFieldDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: FormFieldValues) => void;
  initialData?: FormFieldValues & { id: string };
  title: string;
};

const FormFieldDialog = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  title,
}: FormFieldDialogProps) => {
  const form = useForm<FormFieldValues>({
    resolver: zodResolver(formFieldSchema),
    defaultValues: initialData || {
      title: "",
      field_key: "",
      is_required: false,
    },
  });

  const [isGeneratingKey, setIsGeneratingKey] = useState(false);

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        form.reset(initialData);
      } else {
        form.reset({
          title: "",
          field_key: "",
          is_required: false,
        });
      }
    }
  }, [isOpen, initialData, form]);

  // Generate field_key from title
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "title" && !isGeneratingKey) {
        setIsGeneratingKey(true);
        // Only auto-generate field_key if it's empty or matches the previous auto-generated value
        const currentFieldKey = form.getValues("field_key");
        if (!currentFieldKey || currentFieldKey === generateFieldKey(form.getValues("title") || "")) {
          const fieldKey = generateFieldKey(value.title || "");
          form.setValue("field_key", fieldKey);
        }
        setIsGeneratingKey(false);
      }
    });
    
    return () => subscription.unsubscribe();
  }, [form]);

  const generateFieldKey = (title: string): string => {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, "_");
  };

  const handleSubmit = (values: FormFieldValues) => {
    onSubmit(values);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 pt-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter field title" {...field} className="bg-white" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="field_key"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Field Key</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Enter field key" 
                      {...field} 
                      className="font-mono bg-white"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="is_required"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox 
                      checked={field.value} 
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="cursor-pointer">Required field</FormLabel>
                </FormItem>
              )}
            />
            
            <DialogFooter className="mt-6">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {initialData ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default FormFieldDialog;
