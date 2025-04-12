import React from 'react';
import { Button } from '@/components/ui/button';

type FollowUpSuggestionsProps = {
  suggestions: string[];
  onSuggestionClick: (suggestion: string) => void;
  brandColor?: string;
};

// Utility functions moved to src/utils/followUpSuggestions.ts

// Export only the component
export const FollowUpSuggestions: React.FC<FollowUpSuggestionsProps> = ({ 
  suggestions, 
  onSuggestionClick,
  brandColor = "#060520"
}) => {
  if (!suggestions || suggestions.length === 0) return null;
  
  return (
    <div className="flex flex-wrap gap-2 p-3 justify-center">
      {suggestions.map((suggestion, index) => (
        <Button
          key={index}
          variant="outline"
          size="sm"
          onClick={() => onSuggestionClick(suggestion)}
          className="text-sm border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
          style={{
            borderColor: `${brandColor}50`,
            color: brandColor
          }}
        >
          {suggestion}
        </Button>
      ))}
    </div>
  );
};
