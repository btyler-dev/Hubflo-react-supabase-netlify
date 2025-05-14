import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PublicAgentAPI from '@/components/api/PublicAgentAPI';
import { PublicAgentError } from './PublicAgentError';
import { PublicAgentLoading } from './PublicAgentLoading';
import { usePublicAgentAuth } from '@/hooks/agent/usePublicAgentAuth';
import PublicAgentAuthForm from './PublicAgentAuthForm';
import AgentPreviewTab from '@/components/agent/tabs/AgentPreviewTab';
import { useToast } from '@/hooks/use-toast';

interface PublicAgentChatProps {
  isEmbedded?: boolean;
}

const PublicAgentChat: React.FC<PublicAgentChatProps> = ({
  isEmbedded = false
}) => {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  const [agentData, setAgentData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const { userInfo, needsAuth, saveUserInfo, agentChatUserId } = usePublicAgentAuth(publicId, isEmbedded);

  const handleAgentData = (data: any) => {
    if (data.error) {
      setError(data.error.message || "Failed to load agent");
    } else {
      console.log('PublicAgentChat: Received agent data', {
        agentId: data.agent?.id,
        publicId: data.agent?.public_id,
        title: data.agent?.title
      });
      setAgentData(data);
    }
    setLoading(false);
  };

  const handleAuthFormSubmit = async (formData: any) => {
    try {
      console.log('PublicAgentChat: handleAuthFormSubmit called with form data:', {
        ...formData,
        pre_session_fields: formData.pre_session_fields ? 'Exists with keys: ' + Object.keys(formData.pre_session_fields).join(', ') : 'Missing'
      });
      
      const saved = await saveUserInfo(formData);
      if (!saved) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to save your information. Please try again.",
        });
      }
    } catch (error) {
      console.error("Error in handleAuthFormSubmit:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
      });
    }
  };

  // Return to home on close (if not embedded)
  const handleClose = () => {
    if (!isEmbedded) {
      navigate('/');
    }
  };

  if (loading) {
    return <PublicAgentLoading />;
  }

  if (error) {
    return <PublicAgentError error={error} isEmbedded={isEmbedded} />;
  }

  if (needsAuth) {
    console.log('PublicAgentChat: Showing auth form with agent data', {
      agentId: agentData?.agent?.id,
      formFields: agentData?.agent?.form_fields ? 'Has form_fields' : 'No form_fields'
    });
    
    return (
      <PublicAgentAuthForm
        onSubmit={handleAuthFormSubmit}
        agent={agentData?.agent}
        isEmbedded={isEmbedded}
        organization={agentData?.organization}
      />
    );
  }

  // Always hide the header in embedded view to prevent duplication
  const shouldHideHeader = isEmbedded;

  return (
    <div className="h-full">
      <AgentPreviewTab
        agent={agentData.agent}
        organization={agentData.organization}
        isPublic={true}
        onError={(errorMessage: string) => {
          toast({
            variant: "destructive",
            title: "Error",
            description: errorMessage || "Something went wrong. Please try again."
          });
        }}
        brandColor={agentData.organization?.brand_color || "#060520"}
        hideHeader={shouldHideHeader}
        isMobile={isEmbedded}
        userInfo={{
          ...userInfo,
          id: agentChatUserId
        }}
      />
    </div>
  );
};

// We need to wrap this component with PublicAgentAPI
const PublicAgentChatWithAPI: React.FC<PublicAgentChatProps> = (props) => {
  return (
    <PublicAgentAPI onData={(data) => console.log('PublicAgentAPI provided data', {
      hasAgent: !!data?.agent,
      agentId: data?.agent?.id,
      publicId: data?.agent?.public_id,
    })}>
      <PublicAgentChat {...props} />
    </PublicAgentAPI>
  );
};

export default PublicAgentChatWithAPI;
