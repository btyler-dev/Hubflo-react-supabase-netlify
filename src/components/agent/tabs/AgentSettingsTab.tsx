import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import AgentBasicSettingsForm from "./settings/AgentBasicSettingsForm";
import GeneralInstructionsForm from "./settings/GeneralInstructionsForm";
import SplashPageCustomizationForm from "./settings/SplashPageCustomizationForm";
import { Card, CardContent } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LightbulbIcon, MessageSquareIcon, BellIcon, Target, Users, MessageCircle, Search, HelpCircle, UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

// Create schema for the webhook URL field
const endChatSchema = z.object({
  thank_you_message: z.string().optional(),
});

type EndChatFormValues = z.infer<typeof endChatSchema>;

// Define goal types
const agentGoals = [
  {
    id: "customer_support",
    title: "Customer Support",
    description: "Help users troubleshoot issues and answer product questions",
    icon: <HelpCircle className="h-5 w-5" />,
  },
  {
    id: "sales",
    title: "Sales & Marketing",
    description: "Engage potential customers and help with purchase decisions",
    icon: <Users className="h-5 w-5" />,
  },
  {
    id: "lead_generation",
    title: "Lead Generation",
    description: "Collect information from prospects and qualify leads",
    icon: <Target className="h-5 w-5" />,
  },
  {
    id: "information",
    title: "Information Sharing",
    description: "Provide information and answer questions about your business",
    icon: <MessageCircle className="h-5 w-5" />,
  },
  {
    id: "research",
    title: "Research & Insights",
    description: "Help users find and understand specific information",
    icon: <Search className="h-5 w-5" />,
  },
];

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const [selectedGoal, setSelectedGoal] = useState<string>(agent.goal || "customer_support");
  
  const endChatForm = useForm<EndChatFormValues>({
    resolver: zodResolver(endChatSchema),
    defaultValues: {
      thank_you_message: agent.thank_you_message || "",
    },
  });

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const data = endChatForm.getValues();
      
      // Check if there are actual changes before updating
      const hasChanges = Object.entries(data).some(([key, value]) => 
        agent[key] !== value
      );
      
      if (!hasChanges) {
        return; // Skip update if no changes detected
      }
      
      return await updateAgent(data);
    },
    successMessage: "End of chat settings saved automatically",
    errorMessage: "Failed to auto-save end of chat settings",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    const subscription = endChatForm.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [endChatForm, setDirty]);

  const handleGoalSelect = async (goalId: string) => {
    if (goalId === selectedGoal) return;
    
    setSelectedGoal(goalId);
    await updateAgent({ goal: goalId });
  };

  const renderSectionHeading = (icon: React.ReactNode, title: string) => (
    <div className="flex items-center gap-2 mb-4">
      <div className="p-2 bg-amber-100 rounded-md text-amber-500">
        {icon}
      </div>
      <h3 className="text-lg font-medium">{title}</h3>
    </div>
  );

  return (
    <div className="w-full space-y-6">
      {/* Behavior Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<LightbulbIcon className="h-5 w-5" />, "Behavior")}
            
            {/* Agent Goal Cards */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-gray-700">Agent Goal</h4>
              <p className="text-sm text-gray-500 mb-3">
                Select the primary purpose of your agent. This helps optimize its behavior.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {agentGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className={cn(
                      "border rounded-lg p-4 cursor-pointer transition-all",
                      selectedGoal === goal.id
                        ? "border-2 border-amber-500 bg-amber-50"
                        : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                    )}
                    onClick={() => handleGoalSelect(goal.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        "p-2 rounded-md",
                        selectedGoal === goal.id ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-500"
                      )}>
                        {goal.icon}
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{goal.title}</h4>
                        <p className="text-sm text-gray-500 mt-1">{goal.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <GeneralInstructionsForm 
              agent={agent}
              updateAgent={updateAgent}
            />
            
            <AgentBasicSettingsForm
              agent={agent}
              updateAgent={updateAgent}
              hideTitle={true}
              enableAutoSave={true}
              showOnly={[]}
            />
          </div>
        </CardContent>
      </Card>

      {/* Conversation Starters Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<MessageSquareIcon className="h-5 w-5" />, "Conversation Starters")}
            
            <AgentBasicSettingsForm
              agent={agent}
              updateAgent={updateAgent}
              hideTitle={true}
              enableAutoSave={true}
              showOnly={["welcome_message", "conversation_starters"]}
            />
          </div>
        </CardContent>
      </Card>

      {/* End of Chat Behavior Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<BellIcon className="h-5 w-5" />, "End of Chat Behavior")}
            
            <Form {...endChatForm}>
              <form className="space-y-4">
                <FormField
                  control={endChatForm.control}
                  name="thank_you_message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">Thank You Message</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter a thank you message to display when the conversation ends"
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
            
            <AgentBasicSettingsForm
              agent={agent}
              updateAgent={updateAgent}
              hideTitle={true}
              enableAutoSave={true}
              showOnly={["notification_email", "notification_webhook_url"]}
            />
            
            {isSaving && (
              <div className="flex justify-end">
                <span className="text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Splash Page Customization Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<UserIcon className="h-5 w-5" />, "Splash Page Text")}
            
            <SplashPageCustomizationForm
              agent={agent}
              updateAgent={updateAgent}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentSettingsTab;
