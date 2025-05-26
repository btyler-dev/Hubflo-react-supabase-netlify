import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { clearAllCaches, duplicateTemplateToAgent } from "@/services/templateService";
import { ChevronLeft, ChevronRight, CheckCircle } from "lucide-react";
import { industryService } from "@/services/industryService";
import type { Tables } from "@/types/database.types";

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
    { number: 2, label: 'Template' }
  ];
  
  return (
    <div className="w-full max-w-2xl mx-auto mb-12 px-4">
      <div className="flex items-center justify-between relative">
        {/* Horizontal line background */}
        <div className="absolute top-[18px] left-[25%] right-[25%] h-0.5 bg-gray-200"></div>
        
        {/* Progress line */}
        <div 
          className="absolute top-[18px] left-[25%] h-0.5 bg-[#ecb22d] transition-all duration-300"
          style={{ 
            width: currentStep > 1 ? '50%' : '0%' 
          }}
        ></div>
        
        {/* Step circles */}
        {steps.map((step) => (
          <div key={step.number} className="flex flex-col items-center">
            <button
              className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 relative z-10 ${
                currentStep === step.number
                  ? "bg-[#ecb22d] text-white border-2 border-[#ecb22d]"
                  : currentStep > step.number
                    ? "bg-[#ecb22d] text-white border-2 border-[#ecb22d]"
                    : "bg-white text-gray-400 border-2 border-gray-200"
              }`}
              onClick={() => onStepClick(step.number)}
              disabled={step.number > currentStep}
            >
              {currentStep > step.number ? (
                <CheckCircle className="h-5 w-5" fill="currentColor" />
              ) : (
                step.number
              )}
            </button>
            
            <span className={`mt-2 text-sm font-medium ${
              currentStep === step.number || currentStep > step.number
                ? "text-[#ecb22d]" 
                : "text-gray-500"
            }`}>
              {step.label}
            </span>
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
  onNext: (persona?: Persona) => void;
  selectedPersona: Persona | null;
  setSelectedPersona: (persona: Persona | null) => void;
}) => {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Custom persona for "from scratch" option
  const customPersona: Persona = {
    id: "custom",
    avatar_image_url: null,
    avatar_name: "Custom Agent",
    internal_description: "Create a fully custom agent from scratch",
    type: "Custom",
    catch_phrase: "Build your perfect agent tailored to your needs",
    client_facing_description: "A custom AI agent designed specifically for your business requirements",
    organization_id: null,
    created_by: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Function to get background color based on persona type
  const getPersonaColor = (persona: Persona) => {
    if (persona.id === "custom") {
      return 'bg-gradient-to-b from-gray-500 to-gray-700';
    }
    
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
    
    // If "from scratch" is selected, immediately initiate agent creation
    if (persona.id === "custom") {
      // Wait a moment for visual feedback, then create agent
      setTimeout(() => {
        onNext(persona); // This will trigger agent creation in the main component
      }, 300);
    } else {
      // For regular personas, advance to template selection
      setTimeout(() => {
        onNext(persona);
      }, 300);
    }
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
        // Cast the data to our Persona type and add custom persona at the end
        setPersonas([...(data || []), customPersona]);
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Failed to load personas",
          description: error.message || "An unexpected error occurred."
        });
        // If there's an error, still show the custom persona option
        setPersonas([customPersona]);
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
        <p className="text-gray-600 text-center mb-4">Choose a persona that best fits your agent's role, or create a custom agent from scratch.</p>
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
          
          {/* Centering wrapper */}
          <div className="flex justify-center">
            <div 
              ref={scrollContainerRef}
              className="flex overflow-x-auto pb-6 pt-2 snap-x snap-mandatory space-x-5 no-scrollbar px-3 sm:px-10"
              style={{
                maxWidth: personas.length <= 3 ? 'fit-content' : '100%'
              }}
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
                          {persona.id === "custom" ? "✨" : persona.avatar_name?.substring(0, 2).toUpperCase() || "P"}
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

// Step 2: Template Selection (updated to handle final submission)
const TemplateSelectionStep = ({ 
  onBack,
  selectedPersona,
  selectedTemplate, 
  setSelectedTemplate,
  onCreateAgent
}: { 
  onBack: () => void;
  selectedPersona: Persona | null;
  selectedTemplate: any | null;
  setSelectedTemplate: (template: any | null) => void;
  onCreateAgent: (template: any | null) => void;
}) => {
  const [templates, setTemplates] = useState<any[]>([]);
  const [allTemplates, setAllTemplates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const { organization } = useAuth();
  const { toast } = useToast();

  // Load templates on mount
  useEffect(() => {
    const loadTemplates = async () => {
      if (!organization) return;
      
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("agents")
          .select(`
            *,
            industries (id, name, emoji)
          `)
          .eq("is_template", true)
          .order("created_at", { ascending: false });

        if (error) throw error;

        const templateData = data || [];
        setAllTemplates(templateData);

        // Filter templates by organization industry and persona
        let filteredTemplates = templateData;
        
        if (selectedPersona && selectedPersona.id !== "custom") {
          // For non-custom personas, show templates that match either:
          // 1. The selected persona AND organization industry, OR
          // 2. Just the organization industry (broader selection)
          filteredTemplates = filteredTemplates.filter((template: any) => {
            const matchesPersona = template.persona_id === selectedPersona.id;
            const matchesIndustry = organization.industry_id && template.industry_id === organization.industry_id;
            
            // Include if matches persona OR matches organization industry
            return matchesPersona || matchesIndustry;
          });
        } else if (organization.industry_id) {
          // For custom persona, just filter by organization industry
          filteredTemplates = filteredTemplates.filter((template: any) => 
            template.industry_id === organization.industry_id
          );
        }
        
        setTemplates(filteredTemplates);
      } catch (error: any) {
        console.error("Failed to load templates:", error);
        toast({
          variant: "destructive",
          title: "Failed to load templates",
          description: error.message,
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadTemplates();
  }, [organization, selectedPersona]);

  // Handle template selection and agent creation
  const handleTemplateSelect = (template: any | null) => {
    setSelectedTemplate(template);
    // Immediately create the agent
    setTimeout(() => {
      onCreateAgent(template);
    }, 300);
  };

  const displayedTemplates = showAllTemplates ? allTemplates : templates;

  return (
    <div className="px-4 py-6">
      <div className="mb-12">
        <h2 className="text-3xl font-bold text-center mb-3">Choose a Template</h2>
        <p className="text-gray-600 text-center mb-4">
          {selectedPersona?.id === "custom" 
            ? "Select a template to start from, or create a completely custom agent from scratch."
            : "We've found templates that match your persona and industry. You can also view all available templates."
          }
        </p>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Create from scratch option - only show if custom persona selected */}
          {selectedPersona?.id === "custom" && (
            <div 
              className={`p-6 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${
                selectedTemplate === null
                  ? "border-[#ecb22d] bg-[#ecb22d]/10"
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => handleTemplateSelect(null)}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xl font-bold">
                  ✨
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Create from Scratch</h3>
                  <p className="text-gray-600 text-sm">
                    Build a completely custom agent tailored to your specific needs
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Template grid */}
          {displayedTemplates.length > 0 && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayedTemplates.map((template: any) => (
                  <div 
                    key={template.id}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${
                      selectedTemplate?.id === template.id
                        ? "border-[#ecb22d] bg-[#ecb22d]/10"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => handleTemplateSelect(template)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
                        {template.industries?.emoji || "🤖"}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-base font-semibold mb-1">{template.title}</h3>
                        <p className="text-gray-600 text-sm mb-2 line-clamp-2">
                          {template.description || "No description available"}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span>{template.industries?.name || "Other"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Show all templates toggle */}
              {!showAllTemplates && templates.length !== allTemplates.length && (
                <div className="text-center">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowAllTemplates(true)}
                  >
                    View All Templates ({allTemplates.length})
                  </Button>
                </div>
              )}
            </>
          )}

          {displayedTemplates.length === 0 && !isLoading && (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">No templates available for your selection.</p>
              <p className="text-gray-500 text-sm">You can create a custom agent from scratch using the option above.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Main wizard component - updated for 2-step process
const AgentCreationWizard = ({ onClose }: { onClose: () => void }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const { user, organization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const nextStep = (persona?: Persona) => {
    // Use the passed persona or the current selectedPersona
    const currentPersona = persona || selectedPersona;
    
    // If custom persona is selected, skip to agent creation
    if (currentPersona?.id === "custom") {
      handleCreateAgent(null, currentPersona); // Create from scratch, pass persona directly
    } else {
      setCurrentStep(currentStep + 1);
    }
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

  const handleCreateAgent = async (template: any | null, persona?: Persona | null) => {
    // Use the passed persona or fall back to selectedPersona
    const currentPersona = persona || selectedPersona;
    
    if (!user || !organization) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You must be logged in with an organization to create agents.",
      });
      return;
    }

    if (!currentPersona) {
      toast({
        variant: "destructive",
        title: "Error", 
        description: "Please select a persona before creating your agent.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      if (template) {
        // Duplicate from template
        const { success, agentId, error } = await duplicateTemplateToAgent(
          template.id,
          user.id,
          organization.id
        );

        if (!success) {
          throw new Error(error || "Failed to create agent from template");
        }

        // Clear any cached agent data
        clearAllCaches();

        // Show success state
        setIsSuccess(true);
        
        // Wait 3 seconds and then navigate to the agent detail page
        setTimeout(() => {
          onClose();
          navigate(`/agents/${agentId}`);
        }, 3000);
      } else {
        // Create custom agent from scratch
        const { data, error } = await supabase
          .from("agents")
          .insert({
            title: `${currentPersona.avatar_name} Agent`,
            description: currentPersona.client_facing_description || null,
            organization_id: organization.id,
            created_by: user.id,
            persona_id: currentPersona.id === "custom" ? null : currentPersona.id,
            industry_id: organization.industry_id,
            
            // Set basic defaults for custom agents
            welcome_message: "Hello! How can I help you today?",
            conversation_starters: [],
            thank_you_message: "Thank you for your time!",
            instructions: "You are a helpful AI assistant.",
            restrictions: "Please be professional and helpful.",
            
            is_template: false,
            is_active: true
          })
          .select()
          .single();

        if (error) throw error;

        // Clear any cached agent data
        clearAllCaches();

        // Show success state
        setIsSuccess(true);
        
        // Wait 3 seconds and then navigate to the agent detail page
        setTimeout(() => {
          onClose();
          navigate(`/agents/${data.id}`);
        }, 3000);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
      toast({
        variant: "destructive",
        title: "Error creating agent",
        description: errorMessage,
      });
      setIsSubmitting(false);
    }
  };

  // Render the success screen
  if (isSuccess) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-8">
        {/* Futuristic "Aha Moment" Animation */}
        <div className="relative mb-8">
          {/* Expanding energy rings */}
          <div className="relative w-32 h-32 flex items-center justify-center">
            {/* Outer ring */}
            <div className="absolute inset-0 rounded-full border-4 border-[#ecb22d] opacity-20 animate-ping"></div>
            {/* Middle ring */}
            <div className="absolute inset-2 rounded-full border-3 border-[#ecb22d] opacity-40 animate-ping" style={{ animationDelay: '0.2s' }}></div>
            {/* Inner ring */}
            <div className="absolute inset-4 rounded-full border-2 border-[#ecb22d] opacity-60 animate-ping" style={{ animationDelay: '0.4s' }}></div>
            
            {/* Central spark/star */}
            <div className="relative w-16 h-16 bg-gradient-to-r from-[#ecb22d] to-yellow-400 rounded-full flex items-center justify-center shadow-lg animate-pulse">
              {/* Spark rays */}
              <div className="absolute inset-0">
                <div className="absolute top-0 left-1/2 w-1 h-6 bg-gradient-to-t from-[#ecb22d] to-transparent transform -translate-x-1/2 -translate-y-6 animate-pulse"></div>
                <div className="absolute bottom-0 left-1/2 w-1 h-6 bg-gradient-to-b from-[#ecb22d] to-transparent transform -translate-x-1/2 translate-y-6 animate-pulse"></div>
                <div className="absolute left-0 top-1/2 h-1 w-6 bg-gradient-to-l from-[#ecb22d] to-transparent transform -translate-y-1/2 -translate-x-6 animate-pulse"></div>
                <div className="absolute right-0 top-1/2 h-1 w-6 bg-gradient-to-r from-[#ecb22d] to-transparent transform -translate-y-1/2 translate-x-6 animate-pulse"></div>
                
                {/* Diagonal rays */}
                <div className="absolute top-2 left-2 w-1 h-4 bg-gradient-to-tr from-[#ecb22d] to-transparent transform rotate-45 -translate-x-3 -translate-y-3 animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                <div className="absolute top-2 right-2 w-1 h-4 bg-gradient-to-tl from-[#ecb22d] to-transparent transform -rotate-45 translate-x-3 -translate-y-3 animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                <div className="absolute bottom-2 left-2 w-1 h-4 bg-gradient-to-br from-[#ecb22d] to-transparent transform -rotate-45 -translate-x-3 translate-y-3 animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                <div className="absolute bottom-2 right-2 w-1 h-4 bg-gradient-to-bl from-[#ecb22d] to-transparent transform rotate-45 translate-x-3 translate-y-3 animate-pulse" style={{ animationDelay: '0.1s' }}></div>
              </div>
              
              {/* Central icon - AI/Brain symbol */}
              <div className="relative z-10 text-white text-2xl font-bold">
                🧠
              </div>
            </div>
            
            {/* Floating particles */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-4 left-8 w-2 h-2 bg-[#ecb22d] rounded-full animate-bounce opacity-60" style={{ animationDelay: '0.3s' }}></div>
              <div className="absolute top-12 right-6 w-1 h-1 bg-yellow-400 rounded-full animate-bounce opacity-80" style={{ animationDelay: '0.6s' }}></div>
              <div className="absolute bottom-8 left-12 w-1.5 h-1.5 bg-[#ecb22d] rounded-full animate-bounce opacity-70" style={{ animationDelay: '0.9s' }}></div>
              <div className="absolute bottom-4 right-10 w-1 h-1 bg-yellow-300 rounded-full animate-bounce opacity-60" style={{ animationDelay: '1.2s' }}></div>
            </div>
          </div>
        </div>
        
        {/* Success message */}
        <div className="text-center max-w-md">
          <h2 className="text-3xl font-bold text-gray-800 mb-4 animate-fade-in">
            ✨ Agent Created!
          </h2>
          <p className="text-gray-600 text-lg animate-fade-in" style={{ animationDelay: '0.3s' }}>
            Your AI agent is ready and will be available in just a moment...
          </p>
        </div>
        
        {/* Progress indicator */}
        <div className="mt-8 w-64 bg-gray-200 rounded-full h-2 animate-fade-in" style={{ animationDelay: '0.6s' }}>
          <div className="bg-gradient-to-r from-[#ecb22d] to-yellow-400 h-2 rounded-full animate-pulse" style={{ width: '100%' }}></div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6">
      {/* Smaller main title */}
      <h1 className="text-xl text-center text-gray-600 mb-4">Create New Agent</h1>
      <StepIndicators 
        currentStep={currentStep} 
        totalSteps={2} 
        onStepClick={handleStepClick}
      />
      
      {currentStep === 1 && (
        <PersonaSelectionStep 
          onNext={nextStep} 
          selectedPersona={selectedPersona} 
          setSelectedPersona={setSelectedPersona} 
        />
      )}
      
      {currentStep === 2 && (
        <TemplateSelectionStep 
          onBack={prevStep}
          selectedPersona={selectedPersona}
          selectedTemplate={selectedTemplate} 
          setSelectedTemplate={setSelectedTemplate}
          onCreateAgent={handleCreateAgent}
        />
      )}
    </div>
  );
};

export default AgentCreationWizard; 