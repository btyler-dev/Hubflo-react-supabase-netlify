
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
  
  const customStyles = {
    "--primary": brandColor,
    "--primary-foreground": (brandColor === "#ffffff" || brandColor === "#fff") 
      ? "#000000" 
      : "#ffffff"
  } as React.CSSProperties;

  // For embedded view, just render without the background and no padding/margins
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

  // For normal view, render with full screen modal style
  return (
    <div 
      style={{
        ...customStyles,
        backgroundColor: `${brandColor}17`
      }}
      className="min-h-screen h-screen flex flex-col"
    >
      <div 
        className="bg-white overflow-hidden w-full h-full flex flex-col shadow-lg rounded-lg"
      >
        {children}
      </div>
    </div>
  );
};
