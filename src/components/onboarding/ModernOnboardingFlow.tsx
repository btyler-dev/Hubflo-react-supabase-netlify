import React, { useState, useEffect, useRef } from 'react';
import { useOnboarding } from '@/contexts/OnboardingContext';
import { ChatBubble } from './ChatBubble';
import { UserResponseBubble } from './UserResponseBubble';
import { ResponseOptions } from './ResponseOptions';
import { CompanySize, UserRole, MainObjective, ReferralSource } from '@/types/onboarding.types';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface ConversationStep {
  id: string;
  message: string;
  type: 'buttons' | 'select' | 'multi-select';
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}

const CONVERSATION_STEPS: ConversationStep[] = [
  {
    id: 'company_size',
    message: "Hi there! 👋 I'm here to help you set up your AI agent. What's the size of your company?",
    type: 'buttons',
    options: [
      { value: 'just_me', label: 'Just me' },
      { value: '2_people', label: '2 people' },
      { value: '3_5', label: '3–5' },
      { value: '6_10', label: '6–10' },
      { value: '10_plus', label: '10+' },
      { value: '50_plus', label: '50+' },
    ]
  },
  {
    id: 'user_role',
    message: "Great! And what's your role in the business?",
    type: 'select',
    placeholder: "Select your role",
    options: [
      { value: 'founder_ceo', label: 'Founder/CEO' },
      { value: 'ops_support', label: 'Ops/Support' },
      { value: 'sales', label: 'Sales' },
      { value: 'marketing', label: 'Marketing' },
      { value: 'admin', label: 'Admin' },
      { value: 'other', label: 'Other' },
    ]
  },
  {
    id: 'main_objectives',
    message: "Perfect! What are you hoping to achieve? You can select multiple options.",
    type: 'multi-select',
    options: [
      { value: 'generate_leads', label: 'Generate more leads' },
      { value: 'close_deals', label: 'Close more deals' },
      { value: 'streamline_communication', label: 'Streamline client communication' },
      { value: 'better_support', label: 'Provide better support' },
    ]
  },
  {
    id: 'referral_source',
    message: "Last question - how did you hear about Hubflo?",
    type: 'select',
    placeholder: "Select how you found us",
    options: [
      { value: 'google', label: 'Google' },
      { value: 'linkedin', label: 'LinkedIn' },
      { value: 'instagram', label: 'Instagram' },
      { value: 'facebook', label: 'Facebook' },
      { value: 'referral', label: 'Referral' },
      { value: 'other', label: 'Other' },
    ]
  }
];

export function ModernOnboardingFlow() {
  const { data, updateData, completeOnboarding } = useOnboarding();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [showMessage, setShowMessage] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [userResponses, setUserResponses] = useState<Array<{ step: string; message: string }>>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Store timeout IDs for cleanup
  const timeoutIds = useRef<NodeJS.Timeout[]>([]);

  const currentStep = CONVERSATION_STEPS[currentStepIndex];
  const isLastStep = currentStepIndex === CONVERSATION_STEPS.length - 1;
  const isFirstStep = currentStepIndex === 0;

  // Cleanup function to clear all timeouts
  const clearAllTimeouts = () => {
    timeoutIds.current.forEach(id => clearTimeout(id));
    timeoutIds.current = [];
  };

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      clearAllTimeouts();
    };
  }, []);

  // Helper function to add timeout with cleanup tracking
  const addTimeout = (callback: () => void, delay: number) => {
    const id = setTimeout(() => {
      // Remove this timeout from tracking array
      timeoutIds.current = timeoutIds.current.filter(timeoutId => timeoutId !== id);
      callback();
    }, delay);
    timeoutIds.current.push(id);
    return id;
  };

  // Start the conversation
  useEffect(() => {
    addTimeout(() => {
      setShowMessage(true);
    }, 500);
  }, []);

  const handleTypingComplete = () => {
    addTimeout(() => {
      setShowOptions(true);
    }, 300);
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
      setShowMessage(false);
      setShowOptions(false);
      
      // Show previous message after a brief delay
      addTimeout(() => {
        setShowMessage(true);
      }, 300);
    }
  };

  const getResponseMessage = (stepId: string, value: string | string[]): string => {
    if (Array.isArray(value)) {
      const step = CONVERSATION_STEPS.find(s => s.id === stepId);
      const labels = value.map(v => step?.options.find(opt => opt.value === v)?.label).filter(Boolean);
      return labels.join(', ');
    } else {
      const step = CONVERSATION_STEPS.find(s => s.id === stepId);
      return step?.options.find(opt => opt.value === value)?.label || value;
    }
  };

  const handleResponse = async (value: string | string[]) => {
    const stepId = currentStep.id;
    const newResponses = { ...responses, [stepId]: value };
    setResponses(newResponses);
    
    // Add user response to conversation
    const responseMessage = getResponseMessage(stepId, value);
    setUserResponses(prev => [...prev, { step: stepId, message: responseMessage }]);
    
    // Hide options for smooth transition
    setShowOptions(false);
    
    if (isLastStep) {
      // Process final submission
      setIsProcessing(true);
      
      // Show completion message
      addTimeout(async () => {
        try {
          // Prepare data for submission
          const onboardingData = {
            company_size: newResponses.company_size as CompanySize,
            referral_source: newResponses.referral_source as ReferralSource,
            onboarding_profile: {
              user_role: newResponses.user_role as UserRole,
              main_objectives: Array.isArray(newResponses.main_objectives) 
                ? newResponses.main_objectives as MainObjective[]
                : [newResponses.main_objectives as MainObjective],
            }
          };

          await updateData(onboardingData, false);
          await completeOnboarding();
        } catch (error) {
          console.error('Error completing onboarding:', error);
          setIsProcessing(false);
        }
      }, 1000);
    } else {
      // Move to next step
      addTimeout(() => {
        setCurrentStepIndex(prev => prev + 1);
        setShowMessage(false);
        setShowOptions(false);
        
        // Show next message after a brief delay
        addTimeout(() => {
          setShowMessage(true);
        }, 500);
      }, 800);
    }
  };

  if (isProcessing) {
    return (
      <div className="min-h-screen bg-gradient-to-t from-amber-100/30 via-amber-50/20 to-white relative overflow-hidden">
        {/* Background elements */}
        <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-10 blur-2xl"></div>
        <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-10 blur-2xl"></div>
        
        {/* WhatsApp-style Background Pattern Overlay */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `url(https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/chat_backgrounds/Whatsapp-Style-Background.svg)`,
            backgroundSize: 'cover',
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            opacity: 0.02,
            zIndex: 1,
            pointerEvents: 'none',
            filter: 'sepia(0.3) saturate(0.8) hue-rotate(20deg)',
          }}
        />
        
        {/* Progress indicator */}
        <div className="w-full h-1 bg-gray-100 relative z-10">
          <div className="h-full bg-[#ecb22d] w-full transition-all duration-1000"></div>
        </div>
        
        <div className="flex-1 flex flex-col justify-center items-center px-4 relative z-10">
          <div className="max-w-2xl w-full">
            <ChatBubble 
              message="Awesome! 🎉 Your AI agent is being set up based on your preferences. This will just take a moment..."
              isTyping={true}
              showAvatar={true}
            />
            
            <div className="flex justify-center mt-8">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-[#ecb22d] rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-[#ecb22d] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-[#ecb22d] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-t from-amber-100/30 via-amber-50/20 to-white relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-10 blur-2xl"></div>
      <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-10 blur-2xl"></div>
      
      {/* WhatsApp-style Background Pattern Overlay */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `url(https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/chat_backgrounds/Whatsapp-Style-Background.svg)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          opacity: 0.02,
          zIndex: 1,
          pointerEvents: 'none',
          filter: 'sepia(0.3) saturate(0.8) hue-rotate(20deg)',
        }}
      />
      
      {/* Progress indicator */}
      <div className="w-full h-1 bg-gray-100 relative z-10">
        <div 
          className="h-full bg-[#ecb22d] transition-all duration-500 ease-out"
          style={{ width: `${((currentStepIndex + 1) / CONVERSATION_STEPS.length) * 100}%` }}
        ></div>
      </div>
      
      {/* Back button */}
      {!isFirstStep && (
        <div className="absolute top-6 left-6 z-20">
          <Button
            variant="outline"
            size="sm"
            onClick={handleBack}
            className="flex items-center gap-2 font-normal"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </div>
      )}
      
      {/* Header with logo */}
      <div className="text-center py-8 px-4 relative z-10">
        <div className="flex justify-center">
          <img 
            src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/hubflo%20agents%20horizontal%20dark.svg" 
            alt="Hubflo Agents Logo" 
            className="h-[50px] w-auto" 
          />
        </div>
      </div>
      
      {/* Chat conversation */}
      <div className="flex-1 flex justify-center px-4 pb-8 relative z-10">
        <div className="max-w-2xl w-full">
          {/* Current step */}
          {showMessage && (
            <ChatBubble 
              message={currentStep.message}
              isTyping={true}
              onTypingComplete={handleTypingComplete}
              showAvatar={true}
            />
          )}
          
          {showOptions && (
            <div className="mt-4">
              <ResponseOptions
                type={currentStep.type}
                options={currentStep.options}
                onSelect={handleResponse}
                placeholder={currentStep.placeholder}
                selectedValues={currentStep.type === 'multi-select' ? responses[currentStep.id] || [] : undefined}
                selectedValue={currentStep.type !== 'multi-select' ? responses[currentStep.id] : undefined}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 