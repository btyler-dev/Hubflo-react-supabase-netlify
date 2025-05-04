import React from 'react';
import { Button } from '@/components/ui/button';
import { CalendarCheck } from 'lucide-react';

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

  // No longer checking for embedBubble - show suggestions in all contexts
  console.log('Rendering follow-up suggestions:', suggestions);

  return (
    <div className="w-full overflow-x-auto py-3 px-4 border-b border-gray-100 bg-white"
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        WebkitOverflowScrolling: 'touch'
      }}>
      <div className="flex gap-2 justify-start">
        {suggestions.map((suggestion, index) => {
          // Special styling for "I've booked a slot" button
          const isBookingConfirmation = suggestion === "I've booked a slot";
          
          return (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => onSuggestionClick(suggestion)}
              className={`text-sm border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 whitespace-nowrap flex-shrink-0 ${
                isBookingConfirmation ? 'font-medium' : ''
              }`}
              style={{
                borderColor: isBookingConfirmation ? brandColor : `${brandColor}50`,
                color: brandColor,
                backgroundColor: isBookingConfirmation ? `${brandColor}10` : 'white'
              }}
            >
              {isBookingConfirmation && <CalendarCheck className="mr-1 h-4 w-4" />}
              {suggestion}
            </Button>
          );
        })}
      </div>
    </div>
  );
};
