import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { clearAllCaches } from "@/services/templateService";
import { ChevronLeft, ChevronRight, CheckCircle } from "lucide-react";
import { generateAgentSetup, createFormFieldsFromQuestions } from "@/services/agentGenerationService";
import { checkPlanLimits } from "@/lib/planLimits";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { updateOrganization } from "@/services/organizations";

// Define a type for the personas since it might not be in database.types.ts yet
interface Persona {
  id: string;
  avatar_image_url: string | null;
  avatar_name: string | null;
  internal_description: string | null;
  type: string | null; 
  catch_phrase: string | null;
  client_facing_description: string | null;
  organization_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// Step indicators component with horizontal connected design
const StepIndicators = ({ 
  currentStep, 
  totalSteps,
  onStepClick
}: { 
  currentStep: number; 
  totalSteps: number;
  onStepClick: (step: number) => void;
}) => {
  const steps = [
    { number: 1, label: 'Persona' },
    { number: 2, label: 'Industry' },
    { number: 3, label: 'Describe' }
  ];
  
  return (
    <div className="w-full max-w-2xl mx-auto mb-12 px-4">
      <div className="flex items-center justify-between relative">
        {/* Horizontal line background */}
        <div className="absolute top-[18px] left-[10%] right-[10%] h-0.5 bg-gray-200"></div>
        
        {/* Progress line */}
        <div 
          className="absolute top-[18px] left-[10%] h-0.5 bg-[#ecb22d] transition-all duration-300"
          style={{ 
            width: currentStep > 2 
              ? '80%' 
              : currentStep > 1 
                ? '40%' 
                : '0%' 
          }}
        ></div>
        
        {/* Step circles */}
        {steps.map((step) => (
          <div key={step.number} className="flex flex-col items-center">
            <button 
              onClick={() => {
                if (step.number < currentStep) {
                  onStepClick(step.number);
                }
              }}
              className={`group flex flex-col items-center ${
                step.number < currentStep ? 'cursor-pointer' : 'cursor-default'
              }`}
              disabled={step.number >= currentStep}
              type="button"
            >
              <div 
                className={`w-9 h-9 rounded-full flex items-center justify-center z-10 ${
                  currentStep > step.number
                    ? "bg-[#ecb22d] text-white" 
                    : currentStep === step.number
                      ? "bg-white border-2 border-[#ecb22d] text-[#ecb22d]"
                      : "bg-white border border-gray-300 text-gray-500"
                } transition-all duration-200 ${
                  step.number < currentStep ? "group-hover:scale-110" : ""
                }`}
              >
                {currentStep > step.number ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : currentStep === step.number ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                ) : (
                  <span>{step.number}</span>
                )}
              </div>
              
              <span className={`mt-2 text-sm font-medium ${
                currentStep === step.number || currentStep > step.number
                  ? "text-[#ecb22d]" 
                  : "text-gray-500"
              }`}>
                {step.label}
              </span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// Step 1: Persona Selection
const PersonaSelectionStep = ({ 
  onNext, 
  selectedPersona, 
  setSelectedPersona 
}: { 
  onNext: () => void;
  selectedPersona: Persona | null;
  setSelectedPersona: (persona: Persona) => void;
}) => {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Function to get background color based on persona type
  const getPersonaColor = (persona: Persona) => {
    const colors: Record<string, string> = {
      'Lead Generator': 'from-amber-400 to-[#ecb22d]',
      'Lead Qualifier': 'from-orange-400 to-orange-600',
      'Workflow Manager': 'from-blue-500 to-blue-700',
      'Customer Support': 'from-sky-400 to-sky-600',
      'Intake Specialist': 'from-indigo-400 to-indigo-600',
      'Offboarding Specialist': 'from-fuchsia-400 to-fuchsia-600',
      'Copywriter': 'from-emerald-400 to-emerald-600',
      'Business Development': 'from-cyan-400 to-cyan-600',
      'Data Analyst': 'from-amber-400 to-amber-600',
      'eCommerce': 'from-red-400 to-red-600',
      'Sales Manager': 'from-purple-400 to-purple-600',
    };
    
    const typeColor = persona.type && colors[persona.type] 
      ? colors[persona.type] 
      : 'from-blue-400 to-blue-600';
      
    return `bg-gradient-to-b ${typeColor}`;
  };

  // Function to scroll the container left/right
  const scrollContainer = (direction: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    
    const container = scrollContainerRef.current;
    const scrollAmount = 250; // Card width + margin
    
    if (direction === 'left') {
      container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    } else {
      container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Function to handle persona selection
  const handlePersonaSelect = (persona: Persona) => {
    setSelectedPersona(persona);
    // Wait a moment before advancing to next step so the user can see the selection
    setTimeout(() => {
      onNext();
    }, 300);
  };

  // Fetch personas when component mounts
  useEffect(() => {
    const fetchPersonas = async () => {
      try {
        setIsLoading(true);
        // Use direct any type casting to bypass type checking for the personas table
        // For TypeScript to ignore the type error, we need to cast the entire supabase object
        const result = await (supabase as any)
          .from('personas')
          .select('*');
        const { data, error } = result;
        
        if (error) throw error;
        // Cast the data to our Persona type
        setPersonas(data || []);
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Failed to load personas",
          description: error.message || "An unexpected error occurred."
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchPersonas();
  }, []);

  // Render persona selection cards
  return (
    <div className="px-4 py-6">
      <div className="mb-12">
        <h2 className="text-3xl font-bold text-center mb-3">Select a Persona</h2>
        <p className="text-gray-600 text-center mb-4">Choose a persona that best fits your agent's role and purpose.</p>
        <p className="text-gray-500 text-center text-xs italic sm:hidden">Swipe left/right to view more options</p>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      ) : (
        <div className="relative w-full pb-2">
          {/* Left scroll button */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white/80 hover:bg-white shadow-sm rounded-full h-10 w-10 p-2 hidden sm:flex"
            onClick={() => scrollContainer('left')}
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          
          <div 
            ref={scrollContainerRef}
            className="flex overflow-x-auto pb-6 pt-2 snap-x snap-mandatory space-x-5 no-scrollbar px-3 sm:px-10"
          >
            {personas.map((persona) => (
              <div 
                key={persona.id}
                className={`snap-center flex-shrink-0 w-[220px] sm:w-[230px] h-[320px] rounded-xl persona-card-shadow transition-all duration-300 cursor-pointer focus:outline-none focus:ring-4 focus:ring-white/50 ${
                  selectedPersona?.id === persona.id
                    ? "ring-4 ring-white shadow-xl scale-105 z-10"
                    : "hover:shadow-xl hover:scale-102"
                } ${getPersonaColor(persona)}`}
                onClick={() => handlePersonaSelect(persona)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    handlePersonaSelect(persona);
                    e.preventDefault();
                  }
                }}
              >
                {selectedPersona?.id === persona.id && (
                  <div className="absolute top-3 right-3 z-10">
                    <CheckCircle className="h-6 w-6 text-white fill-white drop-shadow-md" />
                  </div>
                )}
                <div className="flex flex-col h-full relative overflow-hidden">
                  {/* Subtle gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-70 z-0"></div>
                  
                  {/* Avatar image at the top */}
                  <div className="flex justify-center items-center pt-6 pb-3 relative z-10">
                    {persona.avatar_image_url ? (
                      <div className="w-32 h-32 rounded-full border-4 border-white/90 shadow-lg overflow-hidden bg-white/10">
                        <img 
                          src={persona.avatar_image_url} 
                          alt={persona.avatar_name || "Persona"} 
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-32 h-32 rounded-full bg-white/20 flex items-center justify-center text-white text-3xl font-bold border-4 border-white/90 shadow-lg">
                        {persona.avatar_name?.substring(0, 2).toUpperCase() || "P"}
                      </div>
                    )}
                  </div>
                  
                  {/* Card content below the avatar */}
                  <div className="px-5 text-white z-10 text-center mt-2">
                    <h3 className="text-2xl font-bold drop-shadow-sm mb-1">{persona.avatar_name}</h3>
                    <p className="text-white/90 drop-shadow-sm text-sm mb-2">{persona.type}</p>
                    <p className="text-white/80 text-xs italic line-clamp-3">"{persona.catch_phrase}"</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Right scroll button */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white/80 hover:bg-white shadow-sm rounded-full h-10 w-10 p-2 hidden sm:flex"
            onClick={() => scrollContainer('right')}
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        </div>
      )}
    </div>
  );
};

// Step 2: Industry Selection
const IndustrySelectionStep = ({ 
  onNext, 
  onBack,
  selectedIndustry, 
  setSelectedIndustry 
}: { 
  onNext: () => void;
  onBack: () => void;
  selectedIndustry: string | null;
  setSelectedIndustry: (industry: string) => void;
}) => {
  // Industry cards with emojis
  const industries = [
    { id: "financial", name: "Financial Services", emoji: "💰" },
    { id: "legal", name: "Legal Services", emoji: "⚖️" },
    { id: "healthcare", name: "Healthcare", emoji: "🩺" },
    { id: "real-estate", name: "Real Estate", emoji: "🏠" },
    { id: "education", name: "Education", emoji: "🎓" },
    { id: "technology", name: "Technology", emoji: "💻" },
    { id: "retail", name: "Retail", emoji: "🛍️" },
    { id: "hospitality", name: "Hospitality", emoji: "🏨" },
    { id: "manufacturing", name: "Manufacturing", emoji: "🏭" },
    { id: "other", name: "Other", emoji: "🔍" },
  ];

  // Function to handle industry selection
  const handleIndustrySelect = (industry: string) => {
    setSelectedIndustry(industry);
    // Wait a moment before advancing to next step
    setTimeout(() => {
      onNext();
    }, 300);
  };

  return (
    <div className="px-4 py-6">
      <div className="mb-12">
        <h2 className="text-3xl font-bold text-center mb-3">Select Your Industry</h2>
        <p className="text-gray-600 text-center mb-2">Choose the industry your agent will operate in.</p>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {industries.map((industry) => (
          <div 
            key={industry.id}
            className={`p-4 rounded-lg cursor-pointer transition-all hover:scale-105 flex flex-col items-center ${
              selectedIndustry === industry.id
                ? "border-4 border-primary shadow-lg"
                : "border border-gray-200 shadow-sm hover:shadow-md"
            }`}
            onClick={() => handleIndustrySelect(industry.id)}
          >
            <div className="text-4xl mb-2">{industry.emoji}</div>
            <h3 className="text-center font-medium">{industry.name}</h3>
          </div>
        ))}
      </div>
    </div>
  );
};

// Step 3: AI Creation Prompt
const AIPromptStep = ({ 
  onBack,
  onSubmit,
  aiPrompt, 
  setAiPrompt,
  isSubmitting
}: { 
  onBack: () => void;
  onSubmit: () => void;
  aiPrompt: string;
  setAiPrompt: (prompt: string) => void;
  isSubmitting: boolean;
}) => {
  return (
    <div className="px-4 py-6">
      <div className="mb-12">
        <h2 className="text-3xl font-bold text-center mb-3">Describe Your Agent</h2>
        <p className="text-gray-600 text-center mb-2">
          Tell us what your agent should do and what kind of information it should collect.
        </p>
      </div>
      
      <div className="space-y-4 mb-12">
        <Textarea 
          value={aiPrompt} 
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder="Describe what your agent should do and what info it should collect..."
          className="min-h-[200px]"
        />
      </div>

      <div className="flex justify-center mt-10">
        <button 
          onClick={onSubmit} 
          disabled={!aiPrompt.trim() || isSubmitting}
          className={`
            w-full max-w-lg py-4 rounded-full text-white font-semibold text-lg
            relative overflow-hidden transition-all duration-300
            ${!aiPrompt.trim() || isSubmitting ? 'opacity-70 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-[0.98]'}
            bg-gradient-to-r from-purple-600 to-[#ecb22d]
            glow-effect
          `}
        >
          <div className="flex items-center justify-center">
            {isSubmitting ? (
              <>
                <div className="h-5 w-5 mr-3 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                <span>Generating...</span>
              </>
            ) : (
              <>
                <svg className="w-6 h-6 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" 
                    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="white" />
                </svg>
                <span>Generate</span>
              </>
            )}
          </div>
        </button>
      </div>
    </div>
  );
};

// Main wizard component - update to add step navigation
const AgentCreationWizard = ({ onClose }: { onClose: () => void }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null);
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [planLimitError, setPlanLimitError] = useState<string | null>(null);
  
  const { user, organization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const nextStep = () => {
    setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    setCurrentStep(currentStep - 1);
  };
  
  // Handle step navigation
  const handleStepClick = (step: number) => {
    if (step < currentStep) {
      setCurrentStep(step);
    }
  };

  const handleSubmit = async () => {
    if (!user || !organization) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You must be logged in with an organization to create agents.",
      });
      return;
    }

    if (!selectedPersona || !selectedIndustry || !aiPrompt.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please complete all steps before generating your agent.",
      });
      return;
    }

    setIsSubmitting(true);
    setPlanLimitError(null);

    try {
      // Check plan limits before proceeding
      const limitError = await checkPlanLimits(organization.id);
      if (limitError) {
        setPlanLimitError(limitError.message);
        setIsSubmitting(false);
        return;
      }

      // Step 1: Generate AI agent setup
      const { data: aiSetup, error: aiError } = await generateAgentSetup({
        customPrompt: aiPrompt,
        userInstructions: aiPrompt, // Using the same field for now, could be split in UI later
        industry: selectedIndustry,
        persona: {
          clientFacingDescription: selectedPersona.client_facing_description || "",
          internalDescription: selectedPersona.internal_description || "",
        }
      });

      if (aiError) throw aiError;
      if (!aiSetup) throw new Error("Failed to generate agent setup");

      // Step 2: Create the agent with the AI-generated values
      const { data, error } = await supabase
        .from("agents")
        .insert({
          title: `${selectedPersona.avatar_name} - ${selectedIndustry}`,
          description: selectedPersona.client_facing_description || null,
          organization_id: organization.id,
          created_by: user.id,
          persona_id: selectedPersona.id,
          category: selectedIndustry,
          ai_creation_prompt: aiPrompt,
          
          // Add the AI-generated fields
          welcome_message: aiSetup.welcomeMessage,
          conversation_starters: aiSetup.conversationStarters,
          thank_you_message: aiSetup.thankYouMessage,
          instructions: aiSetup.instructions,
          restrictions: aiSetup.restrictions,
        })
        .select()
        .single();

      if (error) throw error;

      // Step 3: Create form fields from questions if any
      if (aiSetup.questions && aiSetup.questions.length > 0) {
        const { success, error: formError } = await createFormFieldsFromQuestions(
          data.id,
          aiSetup.questions
        );
        
        if (!success) {
          console.error("Error creating form fields:", formError);
          // Continue anyway as the agent was created successfully
        }
      }

      // Clear any cached agent data
      clearAllCaches();

      // Increment active_agents_count for the organization
      try {
        // Fetch the current value (if available)
        const { data: orgData, error: orgError } = await supabase
          .from("organizations")
          .select("active_agents_count")
          .eq("id", organization.id)
          .single();
        if (orgError) throw orgError;
        const currentCount = orgData?.active_agents_count || 0;
        // Use the updateOrganization service
        await updateOrganization(organization.id, { active_agents_count: currentCount + 1 });
      } catch (err) {
        console.error("Failed to increment active_agents_count:", err);
        toast({
          variant: "destructive",
          title: "Warning",
          description: "Agent created, but failed to update organization agent count. Please refresh your dashboard.",
        });
        // Consider if we need to roll back agent creation here or retry the count update
      }

      // Show success state
      setIsSuccess(true);
      
      // Wait 3 seconds and then navigate to the agent detail page
      setTimeout(() => {
        onClose();
        navigate(`/agents/${data.id}`);
      }, 3000);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
      toast({
        variant: "destructive",
        title: "Error saving agent",
        description: errorMessage,
      });
      setIsSubmitting(false);
    }
  };

  // Render the success screen
  if (isSuccess) {
    return (
      <div className="px-4 py-8 flex flex-col items-center justify-center">
        <div className="w-48 h-48 mb-6">
          {/* Simple success animation */}
          <div className="animate-pulse bg-[#ecb22d] rounded-full w-24 h-24 mx-auto flex items-center justify-center text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        </div>
        <h2 className="text-2xl font-bold text-center mb-4">Creating Your Agent</h2>
        <p className="text-gray-600 text-center">
          Your agent is being generated. You'll be redirected to the agent details page in a moment.
        </p>
      </div>
    );
  }

  return (
    <div className="py-6">
      {/* Smaller main title */}
      <h1 className="text-xl text-center text-gray-600 mb-4">Create New Agent</h1>
      <StepIndicators 
        currentStep={currentStep} 
        totalSteps={3} 
        onStepClick={handleStepClick}
      />
      
      {planLimitError && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Plan Limit Reached</AlertTitle>
          <AlertDescription>
            {planLimitError}
            <div className="mt-4">
              <Button onClick={() => navigate('/pricing')} variant="secondary">
                Upgrade Plan
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
      
      {currentStep === 1 && (
        <PersonaSelectionStep 
          onNext={nextStep} 
          selectedPersona={selectedPersona} 
          setSelectedPersona={setSelectedPersona} 
        />
      )}
      
      {currentStep === 2 && (
        <IndustrySelectionStep 
          onNext={nextStep} 
          onBack={prevStep}
          selectedIndustry={selectedIndustry} 
          setSelectedIndustry={setSelectedIndustry} 
        />
      )}
      
      {currentStep === 3 && (
        <AIPromptStep 
          onBack={prevStep}
          onSubmit={handleSubmit}
          aiPrompt={aiPrompt}
          setAiPrompt={setAiPrompt}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
};

export default AgentCreationWizard; 