
import { Button } from "@/components/ui/button";
import { Play, RefreshCw } from "lucide-react";

type ResetButtonProps = {
  onReset: () => void;
  isLoading?: boolean;
  canReset?: boolean;
  isMobile?: boolean;
  isPublic?: boolean;
  isInline?: boolean;
  hideHeader?: boolean;
  brandColor?: string;
};

export const ResetButton = ({ 
  onReset, 
  isLoading = false, 
  canReset = true,
  isMobile,
  isPublic,
  isInline,
  hideHeader,
  brandColor
}: ResetButtonProps) => {
  if (!canReset || hideHeader) return null;
  
  // For public chats, we don't render here as the reset button is now in the ChatInput
  if (isPublic) return null;

  if (isInline) {
    return (
      <div className="p-4 bg-white">
        <Button 
          className="w-full" 
          onClick={onReset}
          disabled={isLoading}
          style={brandColor ? { backgroundColor: brandColor } : undefined}
        >
          <Play className="h-4 w-4 mr-2" />
          Reset Conversation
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
        <RefreshCw className="h-3 w-3 mr-1" />
        Start New Conversation
      </Button>
    </div>
  );
};
