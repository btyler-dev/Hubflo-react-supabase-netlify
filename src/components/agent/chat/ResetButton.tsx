
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

type ResetButtonProps = {
  onReset: () => void;
  isLoading: boolean;
  canReset: boolean;
  isMobile?: boolean;
  isPublic?: boolean;
  isInline?: boolean;
  hideHeader?: boolean;
};

export const ResetButton = ({ 
  onReset, 
  isLoading, 
  canReset,
  isMobile,
  isPublic,
  isInline,
  hideHeader
}: ResetButtonProps) => {
  if (!canReset || hideHeader) return null;

  if (isInline) {
    return (
      <div className="p-4 bg-white">
        <Button 
          className="w-full" 
          onClick={onReset}
          disabled={isLoading}
        >
          <Play className="h-4 w-4 mr-2" />
          Reset Conversation
        </Button>
      </div>
    );
  }
  
  if (isMobile && isPublic) {
    return (
      <div className="text-center p-2 border-t fixed bottom-16 left-0 right-0 bg-white z-10">
        <Button 
          variant="outline" 
          onClick={onReset} 
          disabled={isLoading}
          size="sm"
          className="rounded-full text-xs"
        >
          <Play className="h-3 w-3 mr-1" />
          Start New Conversation
        </Button>
      </div>
    );
  }
  
  return (
    <div className="text-center py-2">
      <Button 
        variant="ghost" 
        onClick={onReset} 
        disabled={isLoading}
        size="sm"
        className="text-xs"
      >
        <Play className="h-3 w-3 mr-1" />
        Start New Conversation
      </Button>
    </div>
  );
};
