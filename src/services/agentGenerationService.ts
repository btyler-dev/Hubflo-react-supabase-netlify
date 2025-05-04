import { supabase } from "@/integrations/supabase/client";

interface AgentSetupInput {
  customPrompt: string;
  userInstructions: string;
  industry: string;
  persona: {
    clientFacingDescription: string;
    internalDescription: string;
  };
}

interface AgentSetupOutput {
  welcomeMessage: string;
  conversationStarters: string[];
  thankYouMessage: string;
  instructions: string;
  restrictions: string;
  questions: Array<{
    label: string;
    answerType: string;
    instructions: string;
    isRequired: boolean;
  }>;
}

/**
 * Generate an AI agent setup using OpenAI based on provided inputs
 */
export const generateAgentSetup = async (
  input: AgentSetupInput
): Promise<{ data?: AgentSetupOutput; error?: Error }> => {
  try {
    // Use the Supabase client's functions.invoke method
    const { data, error } = await supabase.functions.invoke('generate-agent-setup', {
      body: input,
    });

    if (error) {
      throw new Error(error.message || 'Failed to call Edge Function');
    }

    if (!data.success) {
      throw new Error(data.error || 'Failed to generate agent setup');
    }

    return { data: data.data };
  } catch (error) {
    console.error('Error generating agent setup:', error);
    return { error: error instanceof Error ? error : new Error('Unknown error occurred') };
  }
};

/**
 * Create form fields from the agent's questions
 */
export const createFormFieldsFromQuestions = async (
  agentId: string,
  questions: AgentSetupOutput['questions']
): Promise<{ success: boolean; error?: Error }> => {
  try {
    // Map questions to form fields format with correct schema
    const formFields = questions.map(question => ({
      agent_id: agentId,
      title: question.label,
      field_key: question.label.toLowerCase().replace(/\s+/g, '_'), // Create a field_key from the label
      description: question.instructions,
      is_required: question.isRequired,
      options: [] // Default empty options
    }));

    // Insert form fields
    const { error } = await supabase
      .from('form_fields')
      .insert(formFields);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error creating form fields:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error : new Error('Failed to create form fields') 
    };
  }
}; 