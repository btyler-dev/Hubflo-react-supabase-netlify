
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ChevronUp, ChevronDown } from "lucide-react";

const formFieldSchema = z.object({
  label: z.string().min(1, "Label is required"),
  type: z.string().min(1, "Field type is required"),
  instructions: z.string().optional(),
  required: z.boolean().default(false),
  options: z.string().optional(),
});

type FormFieldValues = z.infer<typeof formFieldSchema>;

type AgentFormFieldsTabProps = {
  agent: any;
  updateAgent?: (data: Partial<any>) => Promise<boolean>;
};

const AgentFormFieldsTab = ({ agent, updateAgent }: AgentFormFieldsTabProps) => {
  const [formFields, setFormFields] = useState<any[]>(agent.form_fields || []);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentFieldIndex, setCurrentFieldIndex] = useState<number | null>(null);
  const { toast } = useToast();
  
  const form = useForm<FormFieldValues>({
    resolver: zodResolver(formFieldSchema),
    defaultValues: {
      label: "",
      type: "text",
      instructions: "",
      required: false,
      options: "",
    },
  });

  const handleAddField = () => {
    setIsEditing(true);
    setCurrentFieldIndex(null);
    form.reset({
      label: "",
      type: "text",
      instructions: "",
      required: false,
      options: "",
    });
  };

  const handleEditField = (index: number) => {
    const field = formFields[index];
    setIsEditing(true);
    setCurrentFieldIndex(index);
    form.reset({
      label: field.label,
      type: field.type,
      instructions: field.instructions || "",
      required: field.required || false,
      options: field.options ? field.options.join("\n") : "",
    });
  };

  const handleDeleteField = async (index: number) => {
    const updatedFields = [...formFields];
    updatedFields.splice(index, 1);
    setFormFields(updatedFields);
    
    if (updateAgent) {
      try {
        await updateAgent({ form_fields: updatedFields });
        toast({
          title: "Field deleted",
          description: "The question was deleted successfully.",
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to delete the question.",
        });
      }
    }
  };

  const handleMoveField = async (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) || 
      (direction === 'down' && index === formFields.length - 1)
    ) {
      return; // Can't move further
    }
    
    const updatedFields = [...formFields];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    
    // Swap the fields
    [updatedFields[index], updatedFields[newIndex]] = [updatedFields[newIndex], updatedFields[index]];
    
    setFormFields(updatedFields);
    
    if (updateAgent) {
      try {
        await updateAgent({ form_fields: updatedFields });
        toast({
          title: "Field moved",
          description: `The question was moved ${direction}.`,
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error",
          description: `Failed to move the question ${direction}.`,
        });
      }
    }
  };

  const onSubmit = async (data: FormFieldValues) => {
    // Format options if needed
    const formattedField = {
      ...data,
      options: data.type === "select" && data.options 
        ? data.options.split("\n").filter(o => o.trim() !== "") 
        : undefined,
    };
    
    let updatedFields = [...formFields];
    
    if (currentFieldIndex !== null) {
      // Edit existing field
      updatedFields[currentFieldIndex] = formattedField;
    } else {
      // Add new field
      updatedFields.push(formattedField);
    }
    
    setFormFields(updatedFields);
    setIsEditing(false);
    setCurrentFieldIndex(null);
    form.reset();
    
    if (updateAgent) {
      try {
        await updateAgent({ form_fields: updatedFields });
        toast({
          title: currentFieldIndex !== null ? "Field updated" : "Field added",
          description: currentFieldIndex !== null 
            ? "The question was updated successfully." 
            : "A new question was added successfully.",
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to save question changes.",
        });
      }
    }
  };

  return (
    <div className="w-full">
      <p className="text-sm text-muted-foreground mb-4">
        Configure the questions that will be displayed to users before they can start a conversation with this agent.
      </p>
      
      {!isEditing ? (
        <div className="space-y-4">
          {formFields.length > 0 ? (
            <div className="grid gap-4">
              {formFields.map((field, index) => (
                <div key={index} className="flex items-center justify-between p-4 border rounded-md bg-white">
                  <div>
                    <h3 className="font-medium">{field.label}</h3>
                    <p className="text-sm text-muted-foreground">Type: {field.type}</p>
                    {field.required && <span className="text-xs text-red-500">Required</span>}
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleMoveField(index, 'up')}
                      disabled={index === 0}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleMoveField(index, 'down')}
                      disabled={index === formFields.length - 1}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleEditField(index)}
                    >
                      Edit
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleDeleteField(index)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-muted-foreground w-full border-2 border-dashed rounded-md">
              <p>No questions have been created yet.</p>
              <p className="text-sm">Add questions to collect information from users.</p>
            </div>
          )}
          
          <div className="mt-6">
            <Button onClick={handleAddField}>
              Add Question
            </Button>
          </div>
        </div>
      ) : (
        <div className="border rounded-md p-6 bg-white">
          <h3 className="text-lg font-medium mb-4">
            {currentFieldIndex !== null ? "Edit Question" : "Add Question"}
          </h3>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Question Label</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter question label" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Answer Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select answer type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="text">Text</SelectItem>
                        <SelectItem value="textarea">Text Area</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="select">Dropdown</SelectItem>
                        <SelectItem value="number">Number</SelectItem>
                        <SelectItem value="phone">Phone</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="instructions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instructions</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter instructions for this question" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {form.watch("type") === "select" && (
                <FormField
                  control={form.control}
                  name="options"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Options</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter options, one per line"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              
              <FormField
                control={form.control}
                name="required"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel>Required question</FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex gap-2 pt-4">
                <Button type="submit">
                  {currentFieldIndex !== null ? "Update Question" : "Add Question"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsEditing(false);
                    setCurrentFieldIndex(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </div>
      )}
    </div>
  );
};

export default AgentFormFieldsTab;
