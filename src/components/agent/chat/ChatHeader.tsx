
import { Phone, Mail, ListChecks } from "lucide-react";
import { LegalDisclaimer } from "./LegalDisclaimer";

type ChatHeaderProps = {
  agent: any;
  organization?: any;
  brandColor: string;
  isPublic?: boolean;
};

export const ChatHeader = ({ agent, organization, brandColor, isPublic }: ChatHeaderProps) => {
  // Determine display name - prioritize organization name over agent name
  const displayName = organization?.name || agent.agent_name || agent.title;
  // Determine avatar - prioritize organization logo over agent avatar
  const avatarUrl = organization?.logo_url || agent.avatar_url;

  return (
    <div className={`flex flex-col ${isPublic ? '' : 'dark:bg-background'}`}>
      <div 
        className={`text-white p-4 flex items-center justify-between`}
        style={{ backgroundColor: brandColor }}
      >
        <div className="flex items-center gap-4">
          {avatarUrl && (
            <img 
              src={avatarUrl} 
              alt={displayName} 
              className="h-10 w-10 object-contain rounded-full bg-white p-1"
            />
          )}
          <div>
            <h2 className="font-bold text-lg text-white">{displayName}</h2>
            {isPublic && <p className="text-xs opacity-90 text-white">How can we help you today?</p>}
          </div>
        </div>
        
        {/* Contact buttons */}
        <div className="flex items-center gap-2">
          {isPublic && organization?.contact_info?.phone && (
            <a 
              href={`tel:${organization.contact_info.phone}`} 
              className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
              aria-label="Call us"
            >
              <Phone size={16} />
            </a>
          )}
          {isPublic && organization?.contact_info?.email && (
            <a 
              href={`mailto:${organization.contact_info.email}`} 
              className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
              aria-label="Email us"
            >
              <Mail size={16} />
            </a>
          )}
          {organization?.form_fields && organization.form_fields.length > 0 && (
            <button
              className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
              aria-label="Form fields progress"
              title="Form fields progress"
              onClick={() => {
                console.log("Form fields data:", {
                  formFields: organization.form_fields,
                  formData: organization.form_data
                });
              }}
            >
              <ListChecks size={16} />
            </button>
          )}
        </div>
      </div>
      
      {/* Banner image below header - always show if available */}
      {organization?.banner_url && (
        <div className="w-full h-32 overflow-hidden">
          <img 
            src={organization.banner_url} 
            alt={`${organization.name || 'Organization'} banner`}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Legal disclaimer - show below banner if available */}
      {organization?.legal_disclaimer && (
        <LegalDisclaimer 
          disclaimer={organization.legal_disclaimer} 
          brandColor={brandColor} 
        />
      )}
    </div>
  );
};
