import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ChevronUp, ChevronDown, Info, Plus, Trash2, User, Mail, Lock, Phone, Wand2 } from "lucide-react";
import { Tables, TablesInsert, TablesUpdate } from "@/types/database.types";
import { supabase } from "@/integrations/supabase/client";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import * as SwitchPrimitives from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

type Agent = Tables<"agents">;
type DbFormField = Tables<"form_fields">;

// Our extended form field with UI-specific properties
interface FormField extends DbFormField {
  fieldType?: string; // text, select, textarea, etc.
  options?: string[]; // For select fields
  field_type: string; // 'in_conversation' or 'post_conversation'
}

// System reserved fields
interface SystemField {
  id: string;
  title: string;
  fieldType: string;
  icon: React.ReactNode;
  is_required: boolean;
  isSystem: true;
  toggleable?: boolean; // Whether this field can be toggled on/off
  enabled?: boolean;    // Whether this field is currently enabled
}

const formFieldSchema = z.object({
  title: z.string().min(1, "Field title is required"),
  fieldType: z.string().min(1, "Field type is required"),
  instructions: z.string().optional(),
  is_required: z.boolean().default(false),
  options: z.string().optional(),
  position: z.number().optional(),
  field_type: z.string().default('in_conversation'),
});

type FormFieldValues = z.infer<typeof formFieldSchema>;

type FieldSection = 'in_conversation' | 'post_conversation' | 'pre-session';

type AgentFormFieldsTabProps = {
  agent: Agent;
  fieldSection?: FieldSection;
};

// Custom FieldToggle component that matches the skills card style
interface FieldToggleProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  disabled?: boolean;
  className?: string;
}

const FieldToggle: React.FC<FieldToggleProps> = ({ 
  enabled, 
  onToggle, 
  disabled = false,
  className,
}) => {
  return (
    <SwitchPrimitives.Root
      checked={enabled}
      onCheckedChange={onToggle}
      disabled={disabled}
      className={cn(
        "relative inline-flex h-7 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        enabled ? "bg-[rgb(236,178,45)]" : "bg-gray-300",
        className
      )}
    >
      <SwitchPrimitives.Thumb
        className={cn(
          "pointer-events-none block h-6 w-6 rounded-full bg-white shadow-lg ring-0 transition-transform",
          enabled ? "translate-x-7" : "translate-x-0"
        )}
      />
    </SwitchPrimitives.Root>
  );
};

// Contact Info Toggle Component
interface ContactInfoToggleProps {
  label: string;
  icon: React.ReactNode;
  enabled: boolean;
  onToggle: (checked: boolean) => void;
}

const ContactInfoToggle: React.FC<ContactInfoToggleProps> = ({
  label,
  icon,
  enabled,
  onToggle
}) => (
  <div className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
    <div className="space-y-1 flex-1">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="font-medium text-gray-900 text-sm">{label}</h3>
      </div>
    </div>
    <div className="flex items-center space-x-2">
      <FieldToggle 
        enabled={enabled}
        onToggle={onToggle}
      />
    </div>
  </div>
);

// Field Card Component
interface FieldCardProps {
  field: FormField | SystemField;
  index?: number;
  isSystemField?: boolean;
  onEdit?: (index: number) => void;
  onMoveUp?: (index: number) => void;
  onMoveDown?: (index: number) => void;
  onDelete?: (index: number) => void;
  totalFields?: number;
}

const FieldCard: React.FC<FieldCardProps> = ({
  field,
  index,
  isSystemField = false,
  onEdit,
  onMoveUp,
  onMoveDown,
  onDelete,
  totalFields = 0
}) => (
  <div
    key={field.id}
    className={`flex items-center justify-between p-4 border rounded-lg bg-white ${isSystemField ? 'bg-gray-50' : 'hover:shadow cursor-pointer shadow-sm'} transition-all duration-200`}
    onClick={() => !isSystemField && typeof index === 'number' && onEdit?.(index)}
  >
    <div className="space-y-1 flex-1">
      <div className="flex items-center gap-2">
        {isSystemField && 'icon' in field && field.icon}
        <h3 className="font-medium text-gray-900 text-sm">{field.title}</h3>
        {'isDefault' in field && field.isDefault && (
          <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded">Default</span>
        )}
      </div>
      <div className="flex gap-3">
        <span className="text-sm text-muted-foreground flex items-center">
          <span className="inline-block w-2 h-2 rounded-full bg-[#060520] mr-1.5"></span>
          {('fieldType' in field && field.fieldType) || 'Text'}
        </span>
        {!isSystemField && 'instructions' in field && field.instructions && (
          <span className="text-sm text-muted-foreground flex items-center">
            <Info className="h-3 w-3 mr-1 text-gray-400" />
            Has instructions
          </span>
        )}
      </div>
      {'description' in field && field.description && (
        <p className="text-sm text-gray-500">{field.description}</p>
      )}
    </div>
    {!isSystemField && typeof index === 'number' && onMoveUp && onMoveDown && onDelete && (
      <div className="flex gap-2 ml-4">
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => { e.stopPropagation(); onMoveUp(index); }}
          disabled={index === 0}
          className="text-gray-500 hover:text-gray-700"
        >
          <ChevronUp className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => { e.stopPropagation(); onMoveDown(index); }}
          disabled={index === totalFields - 1}
          className="text-gray-500 hover:text-gray-700"
        >
          <ChevronDown className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => { e.stopPropagation(); onDelete(index); }}
          className="bg-red-50 hover:bg-red-100 border-red-200 text-red-600 hover:text-red-700 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    )}
  </div>
);

// Empty State Component
interface EmptyStateBlockProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  buttonText: string;
  buttonColor: string;
  onAdd: () => void;
}

const EmptyStateBlock: React.FC<EmptyStateBlockProps> = ({
  icon,
  title,
  description,
  buttonText,
  buttonColor,
  onAdd
}) => (
  <div className="py-10 text-center text-muted-foreground w-full border-2 border-dashed rounded-lg bg-gray-50">
    <div className="flex flex-col items-center justify-center space-y-3">
      <div className="bg-white p-3 rounded-full border shadow-sm">
        {icon}
      </div>
      <h3 className="font-medium text-gray-900">{title}</h3>
      <p className="text-sm max-w-md mx-auto">
        {description}
      </p>
      <Button
        onClick={onAdd}
        className={`mt-2 gap-2 px-6 py-2 ${buttonColor} text-white rounded-lg font-medium transition-colors`}
      >
        <Plus className="h-4 w-4" />
        {buttonText}
      </Button>
    </div>
  </div>
);

// Add Field Button Component
interface AddFieldButtonProps {
  buttonText: string;
  buttonColor: string;
  onAdd: () => void;
}

const AddFieldButton: React.FC<AddFieldButtonProps> = ({
  buttonText,
  buttonColor,
  onAdd
}) => (
  <div className="mt-4 flex justify-start">
    <Button
      onClick={onAdd}
      className={`gap-2 px-6 py-2 ${buttonColor} text-white rounded-lg font-medium transition-colors`}
    >
      <Plus className="h-4 w-4" />
      {buttonText}
    </Button>
  </div>
);

const AgentFormFieldsTab = ({ agent, fieldSection = 'in_conversation' }: AgentFormFieldsTabProps) => {
  // Force refresh - add a timestamp comment to trigger HMR
  const [formFields, setFormFields] = useState<FormField[]>([]);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentFieldIndex, setCurrentFieldIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [requirePhoneNumber, setRequirePhoneNumber] = useState<boolean>(false);
  const [requireName, setRequireName] = useState<boolean>(true);
  const [requireEmail, setRequireEmail] = useState<boolean>(true);
  const [activeSection, setActiveSection] = useState<FieldSection>('in_conversation');
  const [refreshTrigger, setRefreshTrigger] = useState<number>(Date.now()); // Add refresh trigger
  const { toast } = useToast();

  // Force a refresh on mount
  useEffect(() => {
    // This will trigger a component refresh
    setRefreshTrigger(Date.now());
  }, []);

  // System fields that are always required and cannot be removed
  const systemFields: SystemField[] = [
    {
      id: 'system-name',
      title: 'Name',
      fieldType: 'text',
      icon: <User className="h-4 w-4 mr-2 text-gray-500" />,
      is_required: true,
      isSystem: true,
      toggleable: true,
      enabled: requireName
    },
    {
      id: 'system-email',
      title: 'Email',
      fieldType: 'email',
      icon: <Mail className="h-4 w-4 mr-2 text-gray-500" />,
      is_required: true,
      isSystem: true,
      toggleable: true,
      enabled: requireEmail
    },
    {
      id: 'system-phone',
      title: 'Phone Number',
      fieldType: 'phone',
      icon: <Phone className="h-4 w-4 mr-2 text-gray-500" />,
      is_required: true,
      isSystem: true,
      toggleable: true,
      enabled: requirePhoneNumber
    }
  ].filter(field => !field.toggleable || field.enabled) as SystemField[];

  // Sort fields by their type (in_conversation or post_conversation)
  const inConversationFields = formFields.filter(f => (f as FormField).field_type === 'in_conversation' || !(f as FormField).field_type);
  const postConversationFields = formFields.filter(f => (f as FormField).field_type === 'post_conversation');
  const preSessionFields = formFields.filter(f => (f as FormField).field_type === 'pre-session');

  // Filter fields based on the active section
  const filteredFields = fieldSection 
    ? formFields.filter(f => (f as FormField).field_type === fieldSection)
    : formFields;

  // Fetch form fields for this agent
  useEffect(() => {
    const fetchFormFields = async () => {
      if (!agent?.id) return;

      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("form_fields")
          .select("*")
          .eq("agent_id", agent.id)
          .order("position", { ascending: true });

        if (error) throw error;

        // Add UI display properties to database fields
        const formattedFields: FormField[] = data.map((field, index) => ({
          ...field,
          fieldType: (field as any).answer_type || 'text',
          options: (field as any).options || undefined,
          position: field.position ?? index,
          field_type: (field as any).field_type || 'in_conversation'
        }));

        setFormFields(formattedFields);
      } catch (error) {
        console.error("Error fetching form fields:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load form fields.",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchFormFields();
  }, [agent?.id, toast]);

  // Check if the agent has system field requirements enabled
  useEffect(() => {
    if (agent) {
      // Get contact info settings from agent
      const agentSettings = agent.contact_info as { 
        requirePhoneNumber?: boolean;
        requireName?: boolean;
        requireEmail?: boolean;
        [key: string]: any;
      } || {};
      setRequirePhoneNumber(agentSettings.requirePhoneNumber === true);
      setRequireName(agentSettings.requireName !== false); // Default to true if not set
      setRequireEmail(agentSettings.requireEmail !== false); // Default to true if not set
    }
  }, [agent]);

  // Toggle field requirement
  const toggleFieldRequirement = async (field: string, checked: boolean) => {
    try {
      setIsLoading(true);
      
      // Create or update the contact_info object
      const currentContactInfo = agent.contact_info as { 
        requirePhoneNumber?: boolean;
        requireName?: boolean;
        requireEmail?: boolean;
        [key: string]: any;
      } || {};
      const updatedContactInfo = {
        ...currentContactInfo,
        [field]: checked
      };
      
      // Update the agent in the database
      const { error } = await supabase
        .from("agents")
        .update({ contact_info: updatedContactInfo })
        .eq("id", agent.id);
        
      if (error) throw error;
      
      // Update local state
      if (field === 'requirePhoneNumber') {
        setRequirePhoneNumber(checked);
      } else if (field === 'requireName') {
        setRequireName(checked);
      } else if (field === 'requireEmail') {
        setRequireEmail(checked);
      }
      
      toast({
        title: checked ? `${field.replace('require', '')} enabled` : `${field.replace('require', '')} disabled`,
        description: checked 
          ? `Users will now be asked for their ${field.replace('require', '').toLowerCase()} before chat starts.` 
          : `Users will no longer be asked for their ${field.replace('require', '').toLowerCase()}.`
      });
    } catch (error) {
      console.error(`Error updating ${field} requirement:`, error);
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to update ${field.replace('require', '')} requirement`
      });
    } finally {
      setIsLoading(false);
    }
  };

  const form = useForm<FormFieldValues>({
    resolver: zodResolver(formFieldSchema),
    defaultValues: {
      title: "",
      fieldType: "text",
      instructions: "",
      is_required: false,
      options: "",
      position: 0,
      field_type: 'in_conversation',
    },
  });

  const handleAddField = () => {
    setIsEditing(true);
    setCurrentFieldIndex(null);
    setActiveSection(fieldSection ?? 'in_conversation');
    form.reset({
      title: "",
      fieldType: "text",
      instructions: "",
      is_required: false,
      options: "",
      position: formFields.length,
      field_type: fieldSection,
    });
  };

  const handleEditField = (index: number) => {
    const field = formFields[index];
    setActiveSection(field.field_type as FieldSection);
    setIsEditing(true);
    setCurrentFieldIndex(index);
    form.reset({
      title: field.title,
      fieldType: field.fieldType || "text",
      instructions: field.instructions || "",
      is_required: field.is_required || false,
      options: field.options ? field.options.join("\n") : "",
      position: field.position || index,
      field_type: field.field_type || 'in_conversation',
    });
  };

  const handleDeleteField = async (index: number) => {
    const fieldToDelete = formFields[index];

    if (!fieldToDelete.id) {
      // Field hasn't been saved to DB yet
      const updatedFields = [...formFields];
      updatedFields.splice(index, 1);
      setFormFields(updatedFields);
      return;
    }

    try {
      const { error } = await supabase
        .from("form_fields")
        .delete()
        .eq("id", fieldToDelete.id);

      if (error) throw error;

      // Update local state
      const updatedFields = [...formFields];
      updatedFields.splice(index, 1);

      // Update positions if needed
      const reindexedFields = updatedFields.map((field, idx) => ({
        ...field,
        position: idx,
      }));

      setFormFields(reindexedFields);

      // Update positions in database
      for (const field of reindexedFields) {
        if (field.id) {
          await supabase
            .from("form_fields")
            .update({ position: field.position })
            .eq("id", field.id);
        }
      }

      toast({
        title: "Field deleted",
        description: "The field was deleted successfully.",
      });
    } catch (error) {
      console.error("Error deleting field:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete the field.",
      });
    }
  };

  const handleMoveField = async (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === formFields.length - 1)
    ) {
      return; // Can't move further
    }

    const newIndex = direction === 'up' ? index - 1 : index + 1;

    // Update in memory
    const updatedFields = [...formFields];
    [updatedFields[index], updatedFields[newIndex]] = [updatedFields[newIndex], updatedFields[index]];

    // Update positions
    updatedFields[index].position = index;
    updatedFields[newIndex].position = newIndex;

    setFormFields(updatedFields);

    // Update in database
    try {
      // Update the two fields that were swapped
      const field1 = updatedFields[index];
      const field2 = updatedFields[newIndex];

      if (field1.id) {
        await supabase
          .from("form_fields")
          .update({ position: field1.position })
          .eq("id", field1.id);
      }

      if (field2.id) {
        await supabase
          .from("form_fields")
          .update({ position: field2.position })
          .eq("id", field2.id);
      }

      toast({
        title: "Field moved",
        description: `The field was moved ${direction}.`,
      });
    } catch (error) {
      console.error("Error moving field:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to move the field ${direction}.`,
      });
    }
  };

  // Function to add a form field to the database
  const addFormField = async (fieldData: FormFieldValues) => {
    try {
      // Format options if needed
      const options = fieldData.fieldType === "select" && fieldData.options
        ? fieldData.options.split("\n").filter(o => o.trim() !== "")
        : undefined;

      // Create the data object for the database
      const formFieldData = {
        title: fieldData.title,
        instructions: fieldData.instructions || null,
        is_required: fieldData.is_required || false,
        position: fieldData.position || formFields.length,
        agent_id: agent.id,
        field_type: fieldData.field_type,
        answer_type: fieldData.fieldType,
        options: options ?? null
      };

      // Database operation - using type assertion because TypeScript incorrectly 
      // expects field_key (which doesn't exist in the actual database)
      const { data, error } = await supabase
        .from('form_fields')
        .insert([
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          formFieldData as any
        ])
        .select();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error adding form field:", error);
      return { data: null, error };
    }
  };

  // Function to update a form field in the database
  const updateFormField = async (id: string, fieldData: FormFieldValues) => {
    try {
      // Format options if needed
      const options = fieldData.fieldType === "select" && fieldData.options
        ? fieldData.options.split("\n").filter(o => o.trim() !== "")
        : undefined;

      // Create the data object for the database
      const formFieldData = {
        title: fieldData.title,
        instructions: fieldData.instructions || null,
        is_required: fieldData.is_required || false,
        position: fieldData.position || 0,
        field_type: fieldData.field_type,
        answer_type: fieldData.fieldType,
        options: options ?? null
      };

      // Database operation - using type assertion because TypeScript incorrectly 
      // expects field_key (which doesn't exist in the actual database)
      const { data, error } = await supabase
        .from('form_fields')
        .update(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          formFieldData as any
        )
        .eq('id', id)
        .select();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error updating form field:", error);
      return { data: null, error };
    }
  };

  const onSubmit = async (data: FormFieldValues) => {
    try {
      // Format options if needed
      const options = data.fieldType === "select" && data.options
        ? data.options.split("\n").filter(o => o.trim() !== "")
        : undefined;

      if (currentFieldIndex !== null && formFields[currentFieldIndex].id) {
        // Update existing field
        const { data: updatedField, error } = await updateFormField(
          formFields[currentFieldIndex].id,
          data
        );

        if (error) throw error;

        // Update local state
        const updatedFields = [...formFields];
        updatedFields[currentFieldIndex] = {
          ...updatedField[0], // Use the returned data from the update
          fieldType: data.fieldType,
          options,
        };

        setFormFields(updatedFields);

        toast({
          title: "Field updated",
          description: "The field was updated successfully."
        });
      } else {
        // Create new field
        const { data: newField, error } = await addFormField(data);

        if (error) throw error;

        // Update local state
        const updatedFields = [...formFields];
        updatedFields.push({
          ...newField[0], // Use the returned data from the insert
          fieldType: data.fieldType,
          options,
        });

        setFormFields(updatedFields);

        toast({
          title: "Field added",
          description: "A new field was added successfully."
        });
      }

      setIsEditing(false);
      setCurrentFieldIndex(null);
      form.reset();
    } catch (error) {
      console.error("Error saving field:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save field changes."
      });
    }
  };

  // Update the field interface to support default fields
  interface DefaultField extends SystemField {
    isDefault?: boolean;
    description?: string;
  }

  // Create a default conversation summary field
  const conversationSummaryField: DefaultField = {
    id: 'default-summary',
    title: 'Conversation Summary',
    fieldType: 'text',
    icon: <Wand2 className="h-4 w-4 mr-2 text-purple-500" />,
    is_required: true,
    isSystem: true,
    isDefault: true,
    description: 'By default, your agent will provide you with a summary of all conversations'
  };

  // Helper function to get section-specific colors and text
  const getSectionConfig = (section: FieldSection) => {
    switch(section) {
      case 'pre-session':
        return {
          buttonColor: 'bg-blue-600 hover:bg-blue-700',
          buttonText: 'Add Pre-Chat Field',
          emptyTitle: 'No pre-chat fields',
          emptyDesc: 'Add fields for the AI to collect from users before the conversation starts.',
          icon: <Plus className="h-8 w-8 text-blue-600" />
        };
      case 'post_conversation':
        return {
          buttonColor: 'bg-purple-600 hover:bg-purple-700',
          buttonText: 'Add Extraction Field',
          emptyTitle: 'No additional extraction fields defined',
          emptyDesc: 'Define additional fields to extract from conversations after they end.',
          icon: <Wand2 className="h-8 w-8 text-purple-600" />
        };
      default: // in_conversation
        return {
          buttonColor: 'bg-[#060520] hover:bg-[#0c0c37]',
          buttonText: 'Add Field',
          emptyTitle: 'No fields to ask during conversation',
          emptyDesc: 'Add fields for the AI to collect from users during conversations.',
          icon: <Plus className="h-8 w-8 text-[#060520]" />
        };
    }
  };

  return (
    <div className="w-full">
      {isLoading ? (
        <div className="py-10 text-center text-muted-foreground">
          Loading fields...
        </div>
      ) : !isEditing ? (
        <div className="space-y-6">
          {/* Field content - show appropriate fields based on section */}
          {fieldSection === 'pre-session' && (
            <div>
              {/* Show system fields toggles first on pre-chat tab */}
              <div className="mb-8">
                <h3 className="text-md font-medium text-gray-700 mb-3">Contact information</h3>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <ContactInfoToggle
                    label="Name"
                    icon={<User className="h-4 w-4 mr-2 text-gray-500" />}
                    enabled={requireName}
                    onToggle={(checked) => toggleFieldRequirement('requireName', checked)}
                  />
                  <ContactInfoToggle
                    label="Email"
                    icon={<Mail className="h-4 w-4 mr-2 text-gray-500" />}
                    enabled={requireEmail}
                    onToggle={(checked) => toggleFieldRequirement('requireEmail', checked)}
                  />
                  <ContactInfoToggle
                    label="Phone Number"
                    icon={<Phone className="h-4 w-4 mr-2 text-gray-500" />}
                    enabled={requirePhoneNumber}
                    onToggle={(checked) => toggleFieldRequirement('requirePhoneNumber', checked)}
                  />
                </div>
              </div>
            
              {/* Pre-Session Fields */}
              <h3 className="text-md font-medium text-gray-700 mb-3">Additional pre-chat fields</h3>
              {filteredFields.length > 0 ? (
                <div className="grid gap-3 mt-4">
                  {filteredFields.map((field, index) => 
                    <FieldCard 
                      key={field.id}
                      field={field}
                      index={formFields.indexOf(field)}
                      onEdit={handleEditField}
                      onMoveUp={(idx) => handleMoveField(idx, 'up')}
                      onMoveDown={(idx) => handleMoveField(idx, 'down')}
                      onDelete={handleDeleteField}
                      totalFields={formFields.length}
                    />
                  )}
                </div>
              ) : (
                <EmptyStateBlock
                  icon={<Plus className="h-8 w-8 text-blue-600" />}
                  title="No pre-chat fields"
                  description="Add fields for the AI to collect from users before the conversation starts."
                  buttonText="Add Pre-Chat Field"
                  buttonColor="bg-blue-600 hover:bg-blue-700"
                  onAdd={handleAddField}
                />
              )}
              
              {/* Add Button - only show when we have fields */}
              {filteredFields.length > 0 && (
                <AddFieldButton
                  buttonText="Add Pre-Chat Field"
                  buttonColor="bg-blue-600 hover:bg-blue-700"
                  onAdd={handleAddField}
                />
              )}
            </div>
          )}
          
          {fieldSection === 'in_conversation' && (
            <div>
              {/* In-Conversation Fields */}
              {filteredFields.length > 0 ? (
                <div className="grid gap-3">
                  {filteredFields.map((field, index) => 
                    <FieldCard 
                      key={field.id}
                      field={field}
                      index={formFields.indexOf(field)}
                      onEdit={handleEditField}
                      onMoveUp={(idx) => handleMoveField(idx, 'up')}
                      onMoveDown={(idx) => handleMoveField(idx, 'down')}
                      onDelete={handleDeleteField}
                      totalFields={formFields.length}
                    />
                  )}
                </div>
              ) : (
                <EmptyStateBlock
                  icon={<Plus className="h-8 w-8 text-[#060520]" />}
                  title="No fields to ask during conversation"
                  description="Add fields for the AI to collect from users during conversations."
                  buttonText="Add Field"
                  buttonColor="bg-[#060520] hover:bg-[#0c0c37]"
                  onAdd={handleAddField}
                />
              )}
              
              {filteredFields.length > 0 && (
                <AddFieldButton
                  buttonText="Add New Field"
                  buttonColor="bg-[#060520] hover:bg-[#0c0c37]"
                  onAdd={handleAddField}
                />
              )}
            </div>
          )}
          
          {fieldSection === 'post_conversation' && (
            <div>
              {/* Add default conversation summary card */}
              <div className="mb-4">
                <FieldCard 
                  field={conversationSummaryField}
                  isSystemField={true}
                />
              </div>
              
              {/* Post-Conversation Fields */}
              {filteredFields.length > 0 ? (
                <div className="grid gap-3">
                  {filteredFields.map((field, index) => 
                    <FieldCard 
                      key={field.id}
                      field={field}
                      index={formFields.indexOf(field)}
                      onEdit={handleEditField}
                      onMoveUp={(idx) => handleMoveField(idx, 'up')}
                      onMoveDown={(idx) => handleMoveField(idx, 'down')}
                      onDelete={handleDeleteField}
                      totalFields={formFields.length}
                    />
                  )}
                </div>
              ) : (
                <EmptyStateBlock
                  icon={<Wand2 className="h-8 w-8 text-purple-600" />}
                  title="No additional extraction fields defined"
                  description="Define additional fields to extract from conversations after they end."
                  buttonText="Add Extraction Field"
                  buttonColor="bg-purple-600 hover:bg-purple-700"
                  onAdd={handleAddField}
                />
              )}
              
              {/* Add Button - only show when we have fields */}
              {filteredFields.length > 0 && (
                <AddFieldButton
                  buttonText="Add New Extraction Field"
                  buttonColor="bg-purple-600 hover:bg-purple-700"
                  onAdd={handleAddField}
                />
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="border rounded-lg p-6 bg-white shadow-sm">
          <h3 className="text-lg font-medium mb-6 flex items-center text-gray-900">
            {currentFieldIndex !== null ? (
              <>
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-2 text-blue-500">
                  <path d="M11.8536 1.14645C11.6583 0.951184 11.3417 0.951184 11.1465 1.14645L3.71455 8.57836C3.62459 8.66832 3.55263 8.77461 3.50251 8.89155L2.04044 12.303C1.9599 12.491 2.00189 12.709 2.14646 12.8536C2.29103 12.9981 2.50905 13.0401 2.69697 12.9596L6.10847 11.4975C6.2254 11.4474 6.33168 11.3754 6.42164 11.2855L13.8536 3.85355C14.0488 3.65829 14.0488 3.34171 13.8536 3.14645L11.8536 1.14645ZM4.42161 9.28547L11.5 2.20711L12.7929 3.5L5.71455 10.5784L4.21924 11.2192L3.78081 10.7808L4.42161 9.28547Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path>
                </svg>
                Edit {activeSection === 'post_conversation' ? 'Extraction Field' : 'Field'}
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-2 text-blue-500">
                  <path d="M8 2.75C8 2.47386 7.77614 2.25 7.5 2.25C7.22386 2.25 7 2.47386 7 2.75V7H2.75C2.47386 7 2.25 7.22386 2.25 7.5C2.25 7.77614 2.47386 8 2.75 8H7V12.25C7 12.5261 7.22386 12.75 7.5 12.75C7.77614 12.75 8 12.5261 8 12.25V8H12.25C12.5261 8 12.75 7.77614 12.75 7.5C12.75 7.22386 12.5261 7 12.25 7H8V2.75Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path>
                </svg>
                Add {activeSection === 'post_conversation' ? 'Extraction Field' : 'Field'}
              </>
            )}
          </h3>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{activeSection === 'post_conversation' ? 'Field Label' : 'Field Label'}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={activeSection === 'post_conversation' ? "Enter field label" : "Enter field label"}
                          {...field}
                          className="border-gray-200 focus:border-blue-400 focus:ring-blue-400/20"
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="fieldType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Answer Type</FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <SelectTrigger className="border-gray-200 focus:border-blue-400 focus:ring-blue-400/20">
                            <SelectValue placeholder="Select answer type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Text</SelectItem>
                            <SelectItem value="textarea">Text Area</SelectItem>
                            <SelectItem value="email">Email</SelectItem>
                            <SelectItem value="select">Dropdown</SelectItem>
                            <SelectItem value="number">Number</SelectItem>
                            <SelectItem value="phone">Phone</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="instructions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{activeSection === 'post_conversation' ? 'Extraction Instructions' : 'Instructions'}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={
                          activeSection === 'post_conversation' 
                            ? "Instructions for how to extract this field (e.g., 'Extract the client's budget')"
                            : "Enter instructions for this field"
                        }
                        {...field}
                        className="border-gray-200 focus:border-blue-400 focus:ring-blue-400/20"
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              {form.watch("fieldType") === "select" && (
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
                          className="border-gray-300 focus:border-blue-500 focus:ring-blue-500/30 resize-none bg-white"
                          style={{
                            minHeight: '60px',
                            maxHeight: '140px',
                            height: 'auto',
                            overflowY: 'auto',
                            padding: '10px'
                          }}
                          rows={1} // Start with one row, will auto-grow
                          onInput={(e) => {
                            const target = e.target as HTMLTextAreaElement;
                            target.style.height = 'auto';
                            target.style.height = `${target.scrollHeight}px`;
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="is_required"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 bg-gray-50">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="text-gray-700">{activeSection === 'post_conversation' ? 'Required field' : 'Required field'}</FormLabel>
                      <p className="text-sm text-gray-500">
                        {activeSection === 'post_conversation' 
                          ? "This field should always be provided by the agent"
                          : "Users must answer this field before the conversation can be completed"
                        }
                      </p>
                    </div>
                  </FormItem>
                )}
              />

              {/* Hidden field for the field_type */}
              <FormField
                control={form.control}
                name="field_type"
                render={({ field }) => (
                  <FormItem className="hidden">
                    <FormControl>
                      <input type="hidden" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex gap-3 pt-5">
                <Button 
                  type="submit" 
                  className={activeSection === 'post_conversation' 
                    ? "bg-purple-600 hover:bg-purple-700 text-white" 
                    : "bg-[#060520] hover:bg-[#0c0c37] text-white"
                  }
                >
                  {currentFieldIndex !== null 
                    ? activeSection === 'post_conversation' ? "Update Extraction Field" : "Update Field" 
                    : activeSection === 'post_conversation' ? "Add Extraction Field" : "Add Field"
                  }
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditing(false);
                    setCurrentFieldIndex(null);
                  }}
                  className="border-gray-200 text-gray-700 hover:bg-gray-50"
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
