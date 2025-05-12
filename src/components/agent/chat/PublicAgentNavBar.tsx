import React from "react";
import { Phone, Mail } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tables } from "@/types/database.types";

// Define custom organization type for UI-specific properties
type OrganizationWithUI = Tables<"organizations"> & {
  tagline?: string;
};

interface PublicAgentNavBarProps {
  organization?: OrganizationWithUI;
  agent?: Tables<"agents">;
  brandColor: string;
}

export const PublicAgentNavBar: React.FC<PublicAgentNavBarProps> = ({
  organization,
  agent,
  brandColor
}) => {
  // Determine display name - prioritize organization name over agent name
  const displayName = organization?.name || agent?.agent_name || agent?.title || "Assistant";

  // Determine avatar - prioritize organization logo over agent avatar
  const avatarUrl = organization?.logo_url || agent?.avatar_url;

  // Safely access contact info from organization's JSON
  const contactInfo = organization?.contact_info as Record<string, unknown> || {};
  const phone = typeof contactInfo.phone === 'string' ? contactInfo.phone : undefined;
  const email = typeof contactInfo.email === 'string' ? contactInfo.email : undefined;

  // Agent specific setting for phone number display
  // Show phone if requirePhoneNumber is true or undefined (default), hide if false.
  const agentContactInfo = agent?.contact_info as { requirePhoneNumber?: boolean } | undefined;
  const shouldShowPhoneNumber = agentContactInfo?.requirePhoneNumber !== false;

  return (
    <nav 
      className="w-full flex items-center justify-between px-4 py-2 shadow-sm"
      style={{ backgroundColor: brandColor, color: "#FFFFFF", height: "64px" }}
    >
      {/* Organization Logo and Name */}
      <div className="flex items-center">
        <Avatar className="h-10 w-10 mr-3 bg-white/20">
          {avatarUrl ? (
            <AvatarImage src={avatarUrl} alt={displayName} className="p-0.5 bg-white" />
          ) : (
            <AvatarFallback className="text-white">
              {displayName.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          )}
        </Avatar>
        <h1 className="text-white font-medium text-lg">{displayName}</h1>
      </div>

      {/* Contact Icons */}
      <div className="flex gap-4">
        {shouldShowPhoneNumber && phone && (
          <a
            href={`tel:${phone}`}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
            title={`Call ${displayName}`}
          >
            <Phone size={18} style={{ color: brandColor }} />
          </a>
        )}

        {email && (
          <a
            href={`mailto:${email}`}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
            title={`Email ${displayName}`}
          >
            <Mail size={18} style={{ color: brandColor }} />
          </a>
        )}
      </div>
    </nav>
  );
}; 