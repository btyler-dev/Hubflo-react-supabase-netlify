
import { LegalDisclaimerProps } from "./types";

export const LegalDisclaimer = ({ disclaimer, brandColor }: LegalDisclaimerProps) => {
  if (!disclaimer) return null;
  
  return (
    <div className="w-full px-4 py-2 text-xs text-center" style={{ 
      backgroundColor: `${brandColor}10` // Very light version of brand color
    }}>
      <p className="text-muted-foreground">{disclaimer}</p>
    </div>
  );
};
