
import React from 'react';

interface TypingIndicatorProps {
  brandColor?: string;
}

const TypingIndicator: React.FC<TypingIndicatorProps> = ({ brandColor = "#060520" }) => {
  return (
    <div className="flex items-center space-x-1 my-2 mx-4 animate-fade-in">
      <div className="text-sm text-muted-foreground">Typing</div>
      <div className="flex space-x-1">
        {[0, 1, 2].map((dot) => (
          <div
            key={dot}
            className="w-2 h-2 rounded-full"
            style={{ 
              backgroundColor: brandColor,
              animation: `typingAnimation 1.4s infinite ease-in-out`,
              animationDelay: `${dot * 0.2}s`
            }}
          />
        ))}
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes typingAnimation {
          0%, 20%, 100% { transform: scale(0.8); opacity: 0.6; }
          50% { transform: scale(1.2); opacity: 1; }
        }
      `}} />
    </div>
  );
};

export default TypingIndicator;
