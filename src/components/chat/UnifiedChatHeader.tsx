import React from "react";
import { X, Phone } from "lucide-react";
import { Tables } from "@/types/database.types";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { LucideIconByName } from "@/components/ui/lucide-icon";
import { IconMap } from "@/components/ui/icon-map";

interface UnifiedChatHeaderProps {
  // Header type determines what to show
  type: 'none' | 'basic' | 'withClose';
  
  // Data
  agent: Tables<"agents">;
  organization?: Tables<"organizations">;
  
  // Styling
  brandColor: string;
  
  // Callbacks
  onClose?: () => void;
  
  // Optional display overrides
  showContactInfo?: boolean;
}

export const UnifiedChatHeader: React.FC<UnifiedChatHeaderProps> = ({
  type,
  agent,
  organization,
  brandColor,
  onClose,
  showContactInfo = true
}) => {
  // Don't render anything for 'none' type
  if (type === 'none') {
    return null;
  }

  // Header text: always organization name (following existing rules)
  const displayName = organization?.name || "Assistant";

  // Header image: organization logo only (no fallback to agent avatar)
  const avatarUrl = organization?.logo_url;

  // Safely access contact info from organization's JSON
  const contactInfo = organization?.contact_info as Record<string, unknown> || {};
  const phone = typeof contactInfo.phone === 'string' ? contactInfo.phone : undefined;
  const email = typeof contactInfo.email === 'string' ? contactInfo.email : undefined;

  // Agent specific setting for phone number display
  const agentContactInfo = agent?.contact_info as { requirePhoneNumber?: boolean } | undefined;
  const shouldShowPhoneNumber = agentContactInfo?.requirePhoneNumber !== false;

  return (
    <div
      className="flex items-center justify-between p-4 text-white min-h-[60px]"
      style={{ backgroundColor: brandColor }}
    >
      {/* Left side - Avatar and name */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Avatar - only show if organization has logo */}
        {avatarUrl && (
          <Avatar className="h-10 w-10 mr-3 bg-white/20">
            {typeof avatarUrl === 'string' && IconMap[avatarUrl] ? (
              <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center">
                <LucideIconByName name={avatarUrl} size={20} className="text-gray-700" />
              </div>
            ) : (
              <AvatarImage src={avatarUrl} alt={displayName} className="p-0.5 bg-white object-contain" />
            )}
            <AvatarFallback className="text-white">
              {displayName.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        )}

        {/* Name */}
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold truncate">{displayName}</h1>
        </div>
      </div>

      {/* Right side - Contact info and close button */}
      <div className="flex items-center gap-2">
        {/* Contact info - only show if enabled */}
        {showContactInfo && organization?.contact_info && (
          <>
            {shouldShowPhoneNumber && phone && (
              <a
                href={`tel:${phone}`}
                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
                aria-label="Call us"
              >
                <Phone size={16} />
              </a>
            )}
          </>
        )}

        {/* Close button - only show for 'withClose' type */}
        {type === 'withClose' && onClose && (
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
            aria-label="Close chat"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Legal disclaimer - show if available (like in current PublicAgentNavBar) */}
      {organization?.legal_disclaimer && (
        <div 
          className="absolute top-full left-0 right-0 bg-[#fafafa] text-xs text-center py-2 px-4 border-t border-gray-200 text-gray-600"
          style={{ borderColor: `${brandColor}33` }}
        >
          {organization.legal_disclaimer}
        </div>
      )}
    </div>
  );
}; 