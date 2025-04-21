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

  // Check if this is embedded in a chat bubble
  const isEmbedBubble = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('embedBubble');

  return (
    <div className="w-full overflow-x-auto py-3 px-4 border-b border-gray-100 bg-white"
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        WebkitOverflowScrolling: 'touch'
      }}>
      <div className="flex gap-2 justify-start">
        {suggestions.map((suggestion, index) => (
          <Button
            key={index}
            variant="outline"
            size="sm"
            onClick={() => onSuggestionClick(suggestion)}
            className="text-sm border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 whitespace-nowrap flex-shrink-0"
            style={{
              borderColor: `${brandColor}50`,
              color: brandColor
            }}
          >
            {suggestion}
          </Button>
        ))}
      </div>
    </div>
  );
};
