import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { updateTemplateAgent } from "@/services/templateService";

// Import our new components
import FormHeader from "./form/FormHeader";
import BasicInfoTab from "./form/BasicInfoTab";
import InstructionsTab from "./form/InstructionsTab";
import GuidelinesTab from "./form/GuidelinesTab";
import NotificationsTab from "./form/NotificationsTab";
import FormActions from "./form/FormActions";
import { agentFormSchema, AgentFormValues } from "./form/AgentFormSchema";

type AgentFormProps = {
  agent?: any;
  isEditMode?: boolean;
  isTemplate?: boolean;
};

const AgentForm = ({ agent, isEditMode = false, isTemplate = false }: AgentFormProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, organization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Process conversation starters from form input
  const processConversationStarters = (starters: string | undefined | null): string[] => {
    if (!starters) return [];
    return starters.split('\n').filter(s => s.trim() !== '').map(s => s.trim());
  };

  // Initialize form with agent data if editing
  const form = useForm<AgentFormValues>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: isEditMode && agent
      ? {
          title: agent.title || "",
          description: agent.description || "",
          instructions: agent.instructions || "",
          restrictions: agent.restrictions || "",
          general_instructions: agent.general_instructions || "",
          general_restrictions: agent.general_restrictions || "",
          tone_of_voice: agent.tone_of_voice || "",
          notification_email: agent.notification_email || "",
          is_active: agent.is_active !== undefined ? agent.is_active : true,
          welcome_message: agent.welcome_message || "",
          agent_name: agent.agent_name || "",
          conversation_starters: agent.conversation_starters ? agent.conversation_starters.join('\n') : "",
        }
      : {
          title: "",
          description: "",
          instructions: "",
          restrictions: "",
          general_instructions: "",
          general_restrictions: "",
          tone_of_voice: "",
          notification_email: "",
          is_active: true,
          welcome_message: "",
          agent_name: "",
          conversation_starters: "",
        },
  });

  const onSubmit = async (values: AgentFormValues) => {
    if (!user || !organization) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You must be logged in with an organization to create agents.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Process conversation starters from multiline text to array
      const conversation_starters = processConversationStarters(values.conversation_starters);
      
      if (isEditMode && agent) {
        // If this is a template, use the template service
        if (isTemplate) {
          const { data, error } = await updateTemplateAgent(agent.id, {
            title: values.title,
            description: values.description || null,
            instructions: values.instructions || null,
            restrictions: values.restrictions || null,
            general_instructions: values.general_instructions || null,
            general_restrictions: values.general_restrictions || null,
            tone_of_voice: values.tone_of_voice || null,
            notification_email: values.notification_email || null,
            is_active: values.is_active,
            welcome_message: values.welcome_message || null,
            agent_name: values.agent_name || null,
            conversation_starters: conversation_starters,
          });

          if (error) throw error;
          
          toast({
            title: "Template updated",
            description: "The template has been updated successfully.",
          });
          
          navigate("/settings/admin/templates");
        }
        // Otherwise update as a regular agent
        else {
          // Update existing agent
          const { error } = await supabase
            .from("agents")
            .update({
              title: values.title,
              description: values.description || null,
              instructions: values.instructions || null,
              restrictions: values.restrictions || null,
              general_instructions: values.general_instructions || null,
              general_restrictions: values.general_restrictions || null,
              tone_of_voice: values.tone_of_voice || null,
              notification_email: values.notification_email || null,
              is_active: values.is_active,
              welcome_message: values.welcome_message || null,
              agent_name: values.agent_name || null,
              conversation_starters: conversation_starters,
              updated_at: new Date().toISOString(),
            })
            .eq("id", agent.id);

          if (error) throw error;

          toast({
            title: "Agent updated",
            description: "The agent has been updated successfully.",
          });
          
          navigate(`/agents/${agent.id}`);
        }
      } else {
        // Create new agent
        const { data, error } = await supabase
          .from("agents")
          .insert({
            title: values.title,
            description: values.description || null,
            instructions: values.instructions || null,
            restrictions: values.restrictions || null,
            general_instructions: values.general_instructions || null,
            general_restrictions: values.general_restrictions || null,
            tone_of_voice: values.tone_of_voice || null,
            notification_email: values.notification_email || null,
            is_active: values.is_active,
            welcome_message: values.welcome_message || null,
            agent_name: values.agent_name || null,
            conversation_starters: conversation_starters,
            organization_id: organization.id,
            created_by: user.id,
            is_template: isTemplate,
          })
          .select()
          .single();

        if (error) throw error;

        toast({
          title: isTemplate ? "Template created" : "Agent created",
          description: `Your new ${isTemplate ? 'template' : 'agent'} has been created successfully.`,
        });
        
        if (isTemplate) {
          navigate("/settings/admin/templates");
        } else {
          navigate(`/agents/${data.id}`);
        }
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: `Error saving ${isTemplate ? 'template' : 'agent'}`,
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      {!isTemplate && (
        <FormHeader title={isEditMode ? "Edit Agent" : "Create Agent"} />
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Tabs defaultValue="basic">
            <TabsList className="grid grid-cols-4 mb-8">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="instructions">Instructions</TabsTrigger>
              <TabsTrigger value="guidelines">Guidelines</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
            </TabsList>
            
            <TabsContent value="basic">
              <BasicInfoTab form={form} />
            </TabsContent>
            
            <TabsContent value="instructions">
              <InstructionsTab form={form} />
            </TabsContent>
            
            <TabsContent value="guidelines">
              <GuidelinesTab form={form} />
            </TabsContent>
            
            <TabsContent value="notifications">
              <NotificationsTab form={form} />
            </TabsContent>
          </Tabs>
          
          <FormActions 
            isSubmitting={isSubmitting} 
            isEditMode={isEditMode}
            isTemplate={isTemplate}
          />
        </form>
      </Form>
    </div>
  );
};

export default AgentForm;
