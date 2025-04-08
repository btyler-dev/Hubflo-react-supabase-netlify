
import React from "react";
import { useIsMobile } from "@/hooks/use-mobile";

interface PublicAgentLayoutProps {
  children: React.ReactNode;
  isEmbedded?: boolean;
  brandColor: string;
}

export const PublicAgentLayout: React.FC<PublicAgentLayoutProps> = ({ 
  children, 
  isEmbedded = false,
  brandColor = "#060520"
}) => {
  const isMobile = useIsMobile();
  const brandOpacityColor = `${brandColor}17`;
  
  const customStyles = {
    "--primary": brandColor,
    "--primary-foreground": (brandColor === "#ffffff" || brandColor === "#fff") 
      ? "#000000" 
      : "#ffffff"
  } as React.CSSProperties;

  // For embedded view, just render without the background
  if (isEmbedded) {
    return (
      <div 
        style={customStyles}
        className="w-full h-full flex flex-col bg-white overflow-hidden"
      >
        {children}
      </div>
    );
  }

  // For normal view, render with the styled background
  return (
    <div 
      style={{
        ...customStyles,
        backgroundColor: brandOpacityColor
      }}
      className={`min-h-screen flex flex-col items-center justify-center ${isMobile ? 'p-0' : 'p-4'}`}
    >
      <div 
        className={`
          bg-white rounded-xl shadow-lg overflow-hidden 
          ${isMobile ? 'w-full h-screen max-w-full rounded-none' : 'w-full max-w-4xl h-[calc(100vh-2rem)]'}
          flex flex-col
        `}
      >
        {children}
      </div>
    </div>
  );
};
