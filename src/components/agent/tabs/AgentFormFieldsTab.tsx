
import { useState, useEffect } from "react";
import { Plus, Trash, ChevronUp, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import FormFieldDialog from "../form/FormFieldDialog";
import DeleteConfirmationDialog from "../form/DeleteConfirmationDialog";

type FormField = {
  id: string;
  title: string;
  field_key: string;
  is_required: boolean;
  position: number;
};

interface AgentFormFieldsTabProps {
  agent: any;
}

const AgentFormFieldsTab = ({ agent }: AgentFormFieldsTabProps) => {
  const [formFields, setFormFields] = useState<FormField[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddFieldOpen, setIsAddFieldOpen] = useState(false);
  const [isEditFieldOpen, setIsEditFieldOpen] = useState(false);
  const [isDeleteFieldOpen, setIsDeleteFieldOpen] = useState(false);
  const [selectedField, setSelectedField] = useState<FormField | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (agent?.id) {
      fetchFormFields();
    }
  }, [agent]);

  const fetchFormFields = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("form_fields")
        .select("*")
        .eq("agent_id", agent.id)
        .order("position");

      if (error) throw error;
      
      // Cast the response data to FormField[] since TypeScript doesn't know about our new table
      setFormFields(data as unknown as FormField[]);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to fetch form fields",
        description: error.message || "An unknown error occurred",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddField = async (field: Omit<FormField, "id" | "position">) => {
    try {
      // Find the highest position value
      const highestPosition = formFields.length > 0
        ? Math.max(...formFields.map(field => field.position || 0))
        : 0;

      const { data, error } = await supabase
        .from("form_fields")
        .insert({
          agent_id: agent.id,
          title: field.title,
          field_key: field.field_key,
          is_required: field.is_required,
          position: highestPosition + 1
        })
        .select();

      if (error) throw error;
      
      // Cast the response to FormField
      const newField = data?.[0] as unknown as FormField;
      
      if (newField) {
        setFormFields([...formFields, newField]);
        
        toast({
          title: "Field created",
          description: "Form field has been created successfully.",
        });
      }
      
      setIsAddFieldOpen(false);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to create field",
        description: error.message || "An unknown error occurred",
      });
    }
  };

  const handleEditField = async (field: FormField) => {
    try {
      const { error } = await supabase
        .from("form_fields")
        .update({
          title: field.title,
          field_key: field.field_key,
          is_required: field.is_required,
        })
        .eq("id", field.id);

      if (error) throw error;
      
      setFormFields(
        formFields.map((f) => (f.id === field.id ? field : f))
      );
      
      toast({
        title: "Field updated",
        description: "Form field has been updated successfully.",
      });
      
      setIsEditFieldOpen(false);
      setSelectedField(null);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update field",
        description: error.message || "An unknown error occurred",
      });
    }
  };

  const handleDeleteField = async () => {
    if (!selectedField) return;
    
    try {
      const { error } = await supabase
        .from("form_fields")
        .delete()
        .eq("id", selectedField.id);

      if (error) throw error;
      
      setFormFields(formFields.filter((f) => f.id !== selectedField.id));
      
      toast({
        title: "Field deleted",
        description: "Form field has been deleted successfully.",
      });
      
      setIsDeleteFieldOpen(false);
      setSelectedField(null);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to delete field",
        description: error.message || "An unknown error occurred",
      });
    }
  };

  const moveField = async (id: string, direction: "up" | "down") => {
    const fieldIndex = formFields.findIndex(f => f.id === id);
    if (fieldIndex === -1) return;
    
    if (direction === "up" && fieldIndex === 0) return;
    if (direction === "down" && fieldIndex === formFields.length - 1) return;
    
    const newFormFields = [...formFields];
    const swapIndex = direction === "up" ? fieldIndex - 1 : fieldIndex + 1;
    
    // Swap positions
    const tempPosition = newFormFields[fieldIndex].position;
    newFormFields[fieldIndex].position = newFormFields[swapIndex].position;
    newFormFields[swapIndex].position = tempPosition;
    
    // Swap items in array
    [newFormFields[fieldIndex], newFormFields[swapIndex]] = 
      [newFormFields[swapIndex], newFormFields[fieldIndex]];
    
    setFormFields(newFormFields);
    
    try {
      // Update positions in database for both fields
      const updates = [
        { id: newFormFields[fieldIndex].id, position: newFormFields[fieldIndex].position },
        { id: newFormFields[swapIndex].id, position: newFormFields[swapIndex].position }
      ];
      
      for (const update of updates) {
        const { error } = await supabase
          .from("form_fields")
          .update({ position: update.position })
          .eq("id", update.id);
          
        if (error) throw error;
      }
    } catch (error: any) {
      // Revert the optimistic update
      fetchFormFields();
      
      toast({
        variant: "destructive",
        title: "Failed to reorder fields",
        description: error.message || "An unknown error occurred",
      });
    }
  };

  return (
    <Card className="max-w-4xl">
      <CardContent className="py-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">Form Fields</h2>
          <Button onClick={() => setIsAddFieldOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Field
          </Button>
        </div>

        {isLoading ? (
          <div className="py-6 text-center">Loading form fields...</div>
        ) : formFields.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-muted-foreground mb-4">
              No form fields have been created for this agent yet.
            </p>
            <Button onClick={() => setIsAddFieldOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Field
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Field Key</TableHead>
                <TableHead className="w-[80px]">Required</TableHead>
                <TableHead className="w-[120px]">Order</TableHead>
                <TableHead className="w-[80px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {formFields.map((field) => (
                <TableRow key={field.id}>
                  <TableCell>{field.title}</TableCell>
                  <TableCell className="font-mono text-sm">
                    {field.field_key}
                  </TableCell>
                  <TableCell>
                    <Checkbox checked={field.is_required} disabled />
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => moveField(field.id, "up")}
                        disabled={formFields.indexOf(field) === 0}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => moveField(field.id, "down")}
                        disabled={formFields.indexOf(field) === formFields.length - 1}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedField(field);
                          setIsEditFieldOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedField(field);
                          setIsDeleteFieldOpen(true);
                        }}
                      >
                        <Trash className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {/* Add Field Dialog */}
        <FormFieldDialog 
          isOpen={isAddFieldOpen}
          onClose={() => setIsAddFieldOpen(false)}
          onSubmit={handleAddField}
          title="Add Form Field"
        />

        {/* Edit Field Dialog */}
        {selectedField && (
          <FormFieldDialog
            isOpen={isEditFieldOpen}
            onClose={() => {
              setIsEditFieldOpen(false);
              setSelectedField(null);
            }}
            onSubmit={handleEditField}
            initialData={selectedField}
            title="Edit Form Field"
          />
        )}

        {/* Delete Confirmation Dialog */}
        <DeleteConfirmationDialog
          isOpen={isDeleteFieldOpen}
          onClose={() => {
            setIsDeleteFieldOpen(false);
            setSelectedField(null);
          }}
          onConfirm={handleDeleteField}
          title="Delete Field"
          description={`Are you sure you want to delete the field "${selectedField?.title}"? This action cannot be undone.`}
        />
      </CardContent>
    </Card>
  );
};

export default AgentFormFieldsTab;
