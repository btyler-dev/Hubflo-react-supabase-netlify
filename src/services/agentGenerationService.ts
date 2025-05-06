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
    options?: string;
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
    // Map questions to form fields format - using only core fields that exist in the database
    const formFields = questions.map(question => {
      // Parse options if this is a dropdown question but don't include them in the base object
      let parsedOptions: string[] | null = null;
      if (question.answerType.toLowerCase() === 'dropdown' && question.options) {
        parsedOptions = question.options.split(',').map(option => option.trim());
        console.log(`Parsed dropdown options for "${question.label}":`, parsedOptions);
      }
      
      // Only include fields that are definitely in the database schema
      return {
        agent_id: agentId,
        title: question.label,
        instructions: question.instructions,
        is_required: question.isRequired,
        position: 0
      };
    });

    console.log('Creating form fields from questions:', JSON.stringify(formFields));

    // Insert form fields one by one for better error handling
    for (const field of formFields) {
      const { error } = await supabase
        .from('form_fields')
        .insert([field as any]); // Add type assertion to bypass field_key requirement

      if (error) {
        console.error(`Error creating form field "${field.title}":`, error);
        // Continue trying to insert other fields
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Error creating form fields:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error : new Error('Failed to create form fields') 
    };
  }
};

/**
 * Get the last agent function call for debugging purposes
 */
export const getLastAgentFunctionCall = async (): Promise<{ data?: any; error?: Error }> => {
  try {
    const { data, error } = await supabase.functions.invoke('get-last-agent-setup', {
      body: {},
    });

    if (error) {
      throw new Error(error.message || 'Failed to call Edge Function');
    }

    if (!data.success) {
      throw new Error(data.error || 'Failed to get last agent function call');
    }

    return { data: data.data };
  } catch (error) {
    console.error('Error getting last agent function call:', error);
    return { error: error instanceof Error ? error : new Error('Unknown error occurred') };
  }
};