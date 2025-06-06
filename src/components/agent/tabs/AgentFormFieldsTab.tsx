import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  ChevronUp,
  ChevronDown,
  Info,
  Plus,
  Trash2,
  User,
  Mail,
  Phone,
  Wand2,
} from "lucide-react";
import { Tables } from "@/integrations/supabase/types";
import {
  formFieldsService,
  FormFieldInput,
  ContactInfoSettings,
} from "@/services/formFieldsService";

import * as SwitchPrimitives from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";
import { InfoBanner } from "@/components/ui/info-banner";

/* ------------------------------------------------------------------ */
/* ----------------------------- types ------------------------------ */
/* ------------------------------------------------------------------ */

type Agent = Tables<"agents">;
type DbFormField = Tables<"form_fields">;

interface FormField extends DbFormField {
  fieldType?: string;
  field_type?: string;
}

interface SystemField {
  id: string;
  title: string;
  fieldType: string;
  icon: React.ReactNode;
  is_required: boolean;
  isSystem: true;
  toggleable?: boolean;
  enabled?: boolean;
}

const formFieldSchema = z.object({
  title: z.string().min(1, "Field title is required"),
  fieldType: z.string().min(1, "Field type is required"),
  instructions: z.string().optional(),
  is_required: z.boolean().default(false),
  options: z.string().optional(),
  position: z.number().optional(),
  field_type: z.string().default("in_conversation"),
});

type FormFieldValues = z.infer<typeof formFieldSchema>;
type FieldSection = "in_conversation" | "post_conversation" | "pre-session";

interface AgentFormFieldsTabProps {
  agent: Agent;
  fieldSection?: FieldSection;
}

/* ------------------------------------------------------------------ */
/* --------------------------- components --------------------------- */
/* ------------------------------------------------------------------ */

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
}) => (
  <SwitchPrimitives.Root
    checked={enabled}
    onCheckedChange={onToggle}
    disabled={disabled}
    className={cn(
      "relative inline-flex h-7 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      "disabled:cursor-not-allowed disabled:opacity-50",
      enabled ? "bg-[rgb(236,178,45)]" : "bg-gray-300",
      className,
    )}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none block h-6 w-6 rounded-full bg-white shadow-lg ring-0 transition-transform",
        enabled ? "translate-x-7" : "translate-x-0",
      )}
    />
  </SwitchPrimitives.Root>
);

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
  onToggle,
}) => (
  <div className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
    <div className="space-y-1 flex-1">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="font-medium text-gray-900 text-sm">{label}</h3>
      </div>
    </div>
    <div className="flex items-center space-x-2">
      <FieldToggle enabled={enabled} onToggle={onToggle} />
    </div>
  </div>
);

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
  totalFields = 0,
}) => {
  const handleCardClick = (e: React.MouseEvent) => {
    // Only trigger edit if the click is on the card itself, not on buttons
    if (
      e.target === e.currentTarget ||
      (e.target as Element).closest(".field-content")
    ) {
      if (!isSystemField && typeof index === "number" && onEdit) {
        onEdit(index);
      }
    }
  };

  const handleMoveUp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onMoveUp && typeof index === "number") {
      onMoveUp(index);
    }
  };

  const handleMoveDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onMoveDown && typeof index === "number") {
      onMoveDown(index);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete && typeof index === "number") {
      onDelete(index);
    }
  };

  return (
    <div
      key={field.id}
      className={`flex items-center justify-between p-4 border rounded-lg bg-white ${
        isSystemField ? "bg-gray-50" : "hover:shadow cursor-pointer shadow-sm"
      } transition-all duration-200`}
      onClick={handleCardClick}
    >
      <div className="space-y-1 flex-1 field-content">
        <div className="flex items-center gap-2">
          {isSystemField && "icon" in field && field.icon}
          <h3 className="font-medium text-gray-900 text-sm">{field.title}</h3>
          {"isDefault" in field && field.isDefault && (
            <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded">
              Default
            </span>
          )}
        </div>
        <div className="flex gap-3">
          <span className="text-sm text-muted-foreground flex items-center">
            <span className="inline-block w-2 h-2 rounded-full bg-[#060520] mr-1.5" />
            {("fieldType" in field && field.fieldType) || "Text"}
          </span>
          {!isSystemField && "instructions" in field && field.instructions && (
            <span className="text-sm text-muted-foreground flex items-center">
              <Info className="h-3 w-3 mr-1 text-gray-400" />
              Has instructions
            </span>
          )}
        </div>
        {"description" in field && typeof field.description === "string" && (
          <p className="text-sm text-gray-500">{field.description}</p>
        )}
      </div>
      {!isSystemField &&
        typeof index === "number" &&
        onMoveUp &&
        onMoveDown &&
        onDelete && (
          <div className="flex gap-2 ml-4" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              size="sm"
              onClick={handleMoveUp}
              disabled={index === 0}
              className="text-gray-500 hover:text-gray-700"
              type="button"
            >
              <ChevronUp className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleMoveDown}
              disabled={index === totalFields - 1}
              className="text-gray-500 hover:text-gray-700"
              type="button"
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDelete}
              className="bg-red-50 hover:bg-red-100 border-red-200 text-red-600 hover:text-red-700 transition-colors"
              type="button"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
    </div>
  );
};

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
  onAdd,
}) => (
  <div className="py-10 text-center text-muted-foreground w-full border-2 border-dashed rounded-lg bg-gray-50">
    <div className="flex flex-col items-center justify-center space-y-3">
      <div className="bg-white p-3 rounded-full border shadow-sm">{icon}</div>
      <h3 className="font-medium text-gray-900">{title}</h3>
      <p className="text-sm max-w-md mx-auto">{description}</p>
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

interface AddFieldButtonProps {
  buttonText: string;
  buttonColor: string;
  onAdd: () => void;
}

const AddFieldButton: React.FC<AddFieldButtonProps> = ({
  buttonText,
  buttonColor,
  onAdd,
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

/* ------------------------------------------------------------------ */
/* --------------------------- main hook ---------------------------- */
/* ------------------------------------------------------------------ */

const AgentFormFieldsTab = ({
  agent,
  fieldSection = "in_conversation",
}: AgentFormFieldsTabProps) => {
  const [formFields, setFormFields] = useState<FormField[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [currentFieldIndex, setCurrentFieldIndex] = useState<number | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [requirePhoneNumber, setRequirePhoneNumber] = useState(false);
  const [requireName, setRequireName] = useState(true);
  const [requireEmail, setRequireEmail] = useState(true);
  const [activeSection, setActiveSection] =
    useState<FieldSection>("in_conversation");
  const { toast } = useToast();

  /* ------------------------ data fetching ------------------------ */

  useEffect(() => {
    if (!agent?.id) return;
    const fetchFields = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await formFieldsService.getFormFields(agent.id);
        if (error) throw error;

        const formatted: FormField[] = (data || []).map((f, idx) => ({
          ...f,
          fieldType: (f as any).answer_type ?? "text",
          options: (f as any).options ?? undefined,
          position: f.position ?? idx,
          field_type: (f as any).field_type ?? "in_conversation",
        }));
        setFormFields(formatted);
      } catch (err) {
        console.error(err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load form fields.",
        });
      } finally {
        setIsLoading(false);
      }
    };
    fetchFields();
  }, [agent?.id, toast]);

  /* ------------------------ contact info ------------------------ */

  useEffect(() => {
    const ci =
      (agent?.contact_info as
        | {
            requirePhoneNumber?: boolean;
            requireName?: boolean;
            requireEmail?: boolean;
          }
        | undefined) ?? {};
    setRequirePhoneNumber(ci.requirePhoneNumber === true);
    setRequireName(ci.requireName !== false);
    setRequireEmail(ci.requireEmail !== false);
  }, [agent]);

  const toggleFieldRequirement = async (key: string, checked: boolean) => {
    try {
      const current = (agent.contact_info as ContactInfoSettings) ?? {};
      const updated = { ...current, [key]: checked };

      const { error } = await formFieldsService.updateContactInfoSettings(
        agent.id,
        updated,
      );
      if (error) throw error;

      if (key === "requirePhoneNumber") setRequirePhoneNumber(checked);
      if (key === "requireName") setRequireName(checked);
      if (key === "requireEmail") setRequireEmail(checked);

      toast({
        title: `${key.replace("require", "")} ${
          checked ? "enabled" : "disabled"
        }`,
        description: checked
          ? `Users will now be asked for their ${key
              .replace("require", "")
              .toLowerCase()} before chat starts.`
          : `Users will no longer be asked for their ${key
              .replace("require", "")
              .toLowerCase()}.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to update ${key.replace("require", "")}.`,
      });
    }
  };

  /* --------------------------- react-hook-form --------------------------- */

  const form = useForm<FormFieldValues>({
    resolver: zodResolver(formFieldSchema),
    defaultValues: {
      title: "",
      fieldType: "text",
      instructions: "",
      is_required: false,
      options: "",
      position: 0,
      field_type: "in_conversation",
    },
  });

  /* ---------------------- convenience helpers ---------------------- */

  const handleAddField = () => {
    setIsEditing(true);
    setCurrentFieldIndex(null);
    setActiveSection(fieldSection);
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

  const handleEditField = (idx: number) => {
    const fld = formFields[idx];
    setActiveSection(fld.field_type as FieldSection);
    setIsEditing(true);
    setCurrentFieldIndex(idx);
    form.reset({
      title: fld.title,
      fieldType: fld.fieldType ?? "text",
      instructions: fld.instructions ?? "",
      is_required: fld.is_required ?? false,
      options: fld.options?.join("\n") ?? "",
      position: fld.position ?? idx,
      field_type: fld.field_type ?? "in_conversation",
    });
  };

  const handleDeleteField = async (idx: number) => {
    const f = formFields[idx];
    if (!f.id) {
      const tmp = [...formFields];
      tmp.splice(idx, 1);
      setFormFields(tmp);
      return;
    }
    try {
      const { error } = await formFieldsService.deleteFormField(f.id);
      if (error) throw error;

      const tmp = [...formFields];
      tmp.splice(idx, 1);
      const reindexed = tmp.map((ft, i) => ({ ...ft, position: i }));
      setFormFields(reindexed);

      // Update positions for remaining fields
      const positionUpdates = reindexed
        .filter((r) => r.id)
        .map((r) => ({ id: r.id!, position: r.position }));

      if (positionUpdates.length > 0) {
        await formFieldsService.updateFieldPositions(positionUpdates);
      }

      toast({ title: "Field deleted", description: "Deleted successfully." });
    } catch (err) {
      console.error(err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete field.",
      });
    }
  };

  const moveField = async (idx: number, dir: "up" | "down") => {
    if (
      (dir === "up" && idx === 0) ||
      (dir === "down" && idx === formFields.length - 1)
    )
      return;
    const newIdx = dir === "up" ? idx - 1 : idx + 1;
    const updated = [...formFields];
    [updated[idx], updated[newIdx]] = [updated[newIdx], updated[idx]];
    updated[idx].position = idx;
    updated[newIdx].position = newIdx;
    setFormFields(updated);

    try {
      const f1 = updated[idx];
      const f2 = updated[newIdx];

      const positionUpdates = [];
      if (f1.id) positionUpdates.push({ id: f1.id, position: idx });
      if (f2.id) positionUpdates.push({ id: f2.id, position: newIdx });

      if (positionUpdates.length > 0) {
        await formFieldsService.updateFieldPositions(positionUpdates);
      }

      toast({ title: "Field moved", description: `Moved ${dir}.` });
    } catch (err) {
      console.error(err);
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to move ${dir}.`,
      });
    }
  };

  const upsertFormField = async (
    values: FormFieldValues,
    id?: string | null,
  ) => {
    const opts =
      values.fieldType === "select" && values.options
        ? values.options.split("\n").filter((o) => o.trim() !== "")
        : undefined;

    const payload: FormFieldInput = {
      title: values.title,
      instructions: values.instructions || undefined,
      is_required: values.is_required || false,
      position: values.position ?? 0,
      field_type: values.field_type,
      answer_type: values.fieldType,
      options: opts ?? null,
      agent_id: agent.id,
    };

    if (id) {
      return await formFieldsService.updateFormField(id, payload);
    }
    return await formFieldsService.createFormField(payload);
  };

  const onSubmit = async (data: FormFieldValues) => {
    try {
      let res;
      if (currentFieldIndex !== null && formFields[currentFieldIndex].id) {
        res = await upsertFormField(
          data,
          formFields[currentFieldIndex].id as string,
        );
      } else {
        res = await upsertFormField(data, null);
      }
      if (res.error) throw res.error;
      const returnedField = res.data!;
      const opts =
        data.fieldType === "select" && data.options
          ? data.options.split("\n").filter((o) => o.trim() !== "")
          : undefined;
      const updated = [...formFields];
      if (currentFieldIndex !== null && currentFieldIndex < updated.length) {
        updated[currentFieldIndex] = {
          ...returnedField,
          fieldType: data.fieldType,
          options: opts,
        };
      } else {
        updated.push({
          ...returnedField,
          fieldType: data.fieldType,
          options: opts,
        });
      }
      setFormFields(updated);
      toast({ title: "Saved", description: "Field saved successfully." });
      setIsEditing(false);
      setCurrentFieldIndex(null);
      form.reset();
    } catch (err) {
      console.error(err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save field.",
      });
    }
  };

  /* -------------------------- default field -------------------------- */

  interface DefaultField extends SystemField {
    isDefault?: boolean;
    description?: string;
  }

  const conversationSummaryField: DefaultField = {
    id: "default-summary",
    title: "Conversation Summary",
    fieldType: "text",
    icon: <Wand2 className="h-4 w-4 mr-2 text-purple-500" />,
    is_required: true,
    isSystem: true,
    isDefault: true,
    description:
      "By default, your agent will provide you with a summary of all conversations.",
  };

  /* ----------------------- filtered list ----------------------- */

  const filteredFields = fieldSection
    ? formFields.filter((f) => f.field_type === fieldSection)
    : formFields;

  /* ------------------------------------------------------------------ */
  /* ------------------------------ render ----------------------------- */
  /* ------------------------------------------------------------------ */

  return (
    <div className="w-full">
      {isLoading ? (
        <div className="py-10 text-center text-muted-foreground">
          Loading fields...
        </div>
      ) : !isEditing ? (
        <div className="space-y-6">
          {/* Info banner (always visible) */}
          <InfoBanner>
            Fields can be collected by the AI during a conversation with a user.
            The AI will ask for these fields to gather information.
          </InfoBanner>

          {/* PRE-CHAT TAB -------------------------------------------------- */}
          {fieldSection === "pre-session" && (
            <div>
              {/* contact info toggles */}
              <div className="mb-8">
                <h3 className="text-md font-medium text-gray-700 mb-3">
                  Contact information
                </h3>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <ContactInfoToggle
                    label="Name"
                    icon={<User className="h-4 w-4 mr-2 text-gray-500" />}
                    enabled={requireName}
                    onToggle={(c) => toggleFieldRequirement("requireName", c)}
                  />
                  <ContactInfoToggle
                    label="Email"
                    icon={<Mail className="h-4 w-4 mr-2 text-gray-500" />}
                    enabled={requireEmail}
                    onToggle={(c) => toggleFieldRequirement("requireEmail", c)}
                  />
                  <ContactInfoToggle
                    label="Phone Number"
                    icon={<Phone className="h-4 w-4 mr-2 text-gray-500" />}
                    enabled={requirePhoneNumber}
                    onToggle={(c) =>
                      toggleFieldRequirement("requirePhoneNumber", c)
                    }
                  />
                </div>
              </div>

              {/* extra pre-chat fields */}
              <h3 className="text-md font-medium text-gray-700 mb-3">
                Additional pre-chat fields
              </h3>
              {filteredFields.length ? (
                <div className="grid gap-3 mt-4">
                  {filteredFields.map((f, i) => (
                    <FieldCard
                      key={f.id}
                      field={f}
                      index={i}
                      onEdit={handleEditField}
                      onMoveUp={(idx) => moveField(idx, "up")}
                      onMoveDown={(idx) => moveField(idx, "down")}
                      onDelete={handleDeleteField}
                      totalFields={filteredFields.length}
                    />
                  ))}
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
              {filteredFields.length > 0 && (
                <AddFieldButton
                  buttonText="Add Pre-Chat Field"
                  buttonColor="bg-blue-600 hover:bg-blue-700"
                  onAdd={handleAddField}
                />
              )}
            </div>
          )}

          {/* IN-CONVERSATION TAB ------------------------------------------ */}
          {fieldSection === "in_conversation" && (
            <div>
              {filteredFields.length ? (
                <div className="grid gap-3">
                  {filteredFields.map((f, i) => (
                    <FieldCard
                      key={f.id}
                      field={f}
                      index={i}
                      onEdit={handleEditField}
                      onMoveUp={(idx) => moveField(idx, "up")}
                      onMoveDown={(idx) => moveField(idx, "down")}
                      onDelete={handleDeleteField}
                      totalFields={filteredFields.length}
                    />
                  ))}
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

          {/* POST-CONVERSATION TAB --------------------------------------- */}
          {fieldSection === "post_conversation" && (
            <div>
              <div className="mb-4">
                <FieldCard field={conversationSummaryField} isSystemField />
              </div>
              {filteredFields.length ? (
                <div className="grid gap-3">
                  {filteredFields.map((f, i) => (
                    <FieldCard
                      key={f.id}
                      field={f}
                      index={i}
                      onEdit={handleEditField}
                      onMoveUp={(idx) => moveField(idx, "up")}
                      onMoveDown={(idx) => moveField(idx, "down")}
                      onDelete={handleDeleteField}
                      totalFields={filteredFields.length}
                    />
                  ))}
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
        /* ------------------------ edit/add form ------------------------ */
        <div className="p-6 bg-white">
          <h3 className="text-lg font-medium mb-6 flex items-center text-gray-900">
            {currentFieldIndex !== null ? (
              <>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 15 15"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="mr-2 text-blue-500"
                >
                  <path
                    d="M11.8536 1.14645C11.6583 0.951184 11.3417 0.951184 11.1465 1.14645L3.71455 8.57836C3.62459 8.66832 3.55263 8.77461 3.50251 8.89155L2.04044 12.303C1.9599 12.491 2.00189 12.709 2.14646 12.8536C2.29103 12.9981 2.50905 13.0401 2.69697 12.9596L6.10847 11.4975C6.2254 11.4474 6.33168 11.3754 6.42164 11.2855L13.8536 3.85355C14.0488 3.65829 14.0488 3.34171 13.8536 3.14645L11.8536 1.14645ZM4.42161 9.28547L11.5 2.20711L12.7929 3.5L5.71455 10.5784L4.21924 11.2192L3.78081 10.7808L4.42161 9.28547Z"
                    fill="currentColor"
                    fillRule="evenodd"
                    clipRule="evenodd"
                  />
                </svg>
                Edit{" "}
                {activeSection === "post_conversation"
                  ? "Extraction Field"
                  : "Field"}
              </>
            ) : (
              <>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 15 15"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="mr-2 text-blue-500"
                >
                  <path
                    d="M8 2.75C8 2.47386 7.77614 2.25 7.5 2.25C7.22386 2.25 7 2.47386 7 2.75V7H2.75C2.47386 7 2.25 7.22386 2.25 7.5C2.25 7.77614 2.47386 8 2.75 8H7V12.25C7 12.5261 7.22386 12.75 7.5 12.75C7.77614 12.75 8 12.5261 8 12.25V8H12.25C12.5261 8 12.75 7.77614 12.75 7.5C12.75 7.22386 12.5261 7 12.25 7H8V2.75Z"
                    fill="currentColor"
                    fillRule="evenodd"
                    clipRule="evenodd"
                  />
                </svg>
                Add{" "}
                {activeSection === "post_conversation"
                  ? "Extraction Field"
                  : "Field"}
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
                      <FormLabel>Field Label</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter field label"
                          {...field}
                          className="border-gray-200 focus:shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_2px_rgba(138,163,217,0.5)]"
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
                          <SelectTrigger className="border-gray-200 focus:shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_2px_rgba(138,163,217,0.5)]">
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
                    <FormLabel>
                      {activeSection === "post_conversation"
                        ? "Extraction Instructions"
                        : "Instructions"}
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={
                          activeSection === "post_conversation"
                            ? "Instructions for how to extract this field"
                            : "Enter instructions for this field"
                        }
                        {...field}
                        className="border-gray-200 focus:shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_2px_rgba(138,163,217,0.5)]"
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
                          className="border-gray-300 focus:shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_2px_rgba(138,163,217,0.5)] resize-none bg-white"
                          style={{
                            minHeight: 60,
                            maxHeight: 140,
                            height: "auto",
                            overflowY: "auto",
                            padding: 10,
                          }}
                          rows={1}
                          onInput={(e) => {
                            const t = e.target as HTMLTextAreaElement;
                            t.style.height = "auto";
                            t.style.height = `${t.scrollHeight}px`;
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
                        className="mt-1 h-4 w-4 rounded border-gray-300 text-[#8aa3d9] focus:ring-2 focus:ring-[rgba(138,163,217,0.5)]"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="text-gray-700">
                        Required field
                      </FormLabel>
                      <p className="text-sm text-gray-500">
                        {activeSection === "post_conversation"
                          ? "This field should always be provided by the agent"
                          : "Users must answer this field before the conversation can be completed"}
                      </p>
                    </div>
                  </FormItem>
                )}
              />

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
                  className={
                    activeSection === "post_conversation"
                      ? "bg-purple-600 hover:bg-purple-700 text-white"
                      : "bg-[#060520] hover:bg-[#0c0c37] text-white"
                  }
                >
                  {currentFieldIndex !== null
                    ? activeSection === "post_conversation"
                      ? "Update Extraction Field"
                      : "Update Field"
                    : activeSection === "post_conversation"
                      ? "Add Extraction Field"
                      : "Add Field"}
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
