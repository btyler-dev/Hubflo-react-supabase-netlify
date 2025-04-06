
import { useState, useEffect } from "react";
import { Check, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface FullScreenLoaderProps {
  isOpen: boolean;
  onComplete: () => void;
  messages: string[];
  completionDelay?: number;
  forcedStep?: number;
}

export function FullScreenLoader({ 
  isOpen, 
  onComplete, 
  messages, 
  completionDelay = 1000,
  forcedStep = -1
}: FullScreenLoaderProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [showCompletionAnimation, setShowCompletionAnimation] = useState(false);
  const [autoClose, setAutoClose] = useState(true);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(0);
      setIsComplete(false);
      setShowCompletionAnimation(false);
      setAutoClose(true);
      return;
    }

    // If forcedStep is provided and valid, use it to control the step
    if (forcedStep >= 0 && forcedStep < messages.length) {
      setCurrentStep(forcedStep);
      return;
    }

    if (currentStep < messages.length) {
      const timer = setTimeout(() => {
        setCurrentStep(prev => prev + 1);
      }, 2000); // Each message shows for 2 seconds
      
      return () => clearTimeout(timer);
    } else if (!isComplete) {
      setIsComplete(true);
      setShowCompletionAnimation(true);
      
      // Only auto-close if the flag is true
      if (autoClose) {
        const timer = setTimeout(() => {
          onComplete();
        }, completionDelay);
        
        return () => clearTimeout(timer);
      }
    }
  }, [isOpen, currentStep, messages.length, isComplete, completionDelay, onComplete, forcedStep, autoClose]);

  const handleNextClick = () => {
    onComplete();
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="max-w-full w-full h-full max-h-screen m-0 p-0 bg-black/90 rounded-none border-none overflow-hidden flex items-center justify-center">
        <div className="flex flex-col items-center justify-center space-y-8 p-4 max-w-md text-center">
          {!showCompletionAnimation ? (
            <>
              <div className="rounded-full border-4 border-primary border-t-transparent w-24 h-24 animate-spin" />
              
              <div className="space-y-4">
                {messages.map((message, index) => (
                  <p 
                    key={index} 
                    className={cn(
                      "text-xl md:text-2xl text-white transition-all duration-500 transform",
                      index < currentStep 
                        ? "opacity-50 translate-y-0 scale-95" 
                        : index === currentStep 
                          ? "opacity-100 translate-y-0 scale-100" 
                          : "opacity-0 translate-y-8 scale-90"
                    )}
                  >
                    {message}
                  </p>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center space-y-8 animate-scale-in">
              <div className="rounded-full bg-green-500 p-4 animate-bounce">
                <Check className="h-16 w-16 text-white" />
              </div>
              <p className="text-2xl md:text-3xl text-white font-semibold">
                Your AI agents have been set up!
              </p>
              
              <Button 
                onClick={handleNextClick}
                className="mt-6 bg-[#9b87f5] hover:bg-[#7E69AB] text-white px-8 py-2"
              >
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
