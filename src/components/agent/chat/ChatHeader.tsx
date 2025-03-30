
import { Phone, Mail } from "lucide-react";

type ChatHeaderProps = {
  agent: any;
  organization?: any;
  brandColor: string;
  isPublic?: boolean;
};

export const ChatHeader = ({ agent, organization, brandColor, isPublic }: ChatHeaderProps) => {
  const legalNotice = organization?.legal_notice || "By using this AI assistant, you agree to our Terms of Service and OpenAI's Terms of Use.\n\nThis assistant might generate inaccurate information and does not have access to your personal or confidential data.";
  
  return (
    <div className={`flex flex-col ${isPublic ? '' : 'dark:bg-background'}`}>
      <div 
        className={`text-white p-4 flex items-center justify-between ${isPublic ? 'sticky top-0 z-10' : ''}`}
        style={{ backgroundColor: brandColor }}
      >
        <div className="flex items-center gap-4">
          {(organization?.logo_url || agent.avatar_url) && (
            <img 
              src={organization?.logo_url || agent.avatar_url} 
              alt={organization?.name || agent.title} 
              className="h-10 w-10 object-contain rounded-full bg-white p-1"
            />
          )}
          <div>
            <h2 className="font-bold text-lg">{organization?.name || agent.agent_name || agent.title}</h2>
            {isPublic && <p className="text-xs opacity-90">How can we help you today?</p>}
          </div>
        </div>
        
        {/* Contact buttons */}
        {isPublic && (
          <div className="flex items-center gap-2">
            {organization?.contact_info?.phone && (
              <a 
                href={`tel:${organization.contact_info.phone}`} 
                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
                aria-label="Call us"
              >
                <Phone size={16} />
              </a>
            )}
            {organization?.contact_info?.email && (
              <a 
                href={`mailto:${organization.contact_info.email}`} 
                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
                aria-label="Email us"
              >
                <Mail size={16} />
              </a>
            )}
          </div>
        )}
      </div>
      
      {/* Legal notice */}
      {legalNotice && (
        <div className="p-2 text-xs text-gray-500 border-b dark:border-gray-700">
          {legalNotice.split('\n\n').map((paragraph, index) => (
            <p key={index} className="mb-1 last:mb-0">{paragraph}</p>
          ))}
        </div>
      )}
    </div>
  );
};
