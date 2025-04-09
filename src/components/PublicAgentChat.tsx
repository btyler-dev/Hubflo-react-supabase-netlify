
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePublicAgent } from "@/hooks/agent/usePublicAgent";
import { usePublicAgentAuth } from "@/hooks/agent/usePublicAgentAuth";
import { PublicAgentLayout } from "@/components/agent/public/PublicAgentLayout";
import { PublicAgentError } from "@/components/agent/public/PublicAgentError";
import { PublicAgentLoading } from "@/components/agent/public/PublicAgentLoading";

const PublicAgentChat = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [searchParams] = useSearchParams();
  const isEmbedded = searchParams.get('embed') === 'true';
  const hideHeader = searchParams.get('hideHeader') === 'true' || isEmbedded;
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  
  // Fetch agent data
  const { agent, organization, isLoading, error } = usePublicAgent(publicId);
  
  // Handle authentication
  const { userInfo, needsAuth } = usePublicAgentAuth(publicId, isEmbedded);
  
  // Handle redirection to auth page if needed
  if (needsAuth) {
    console.log("No user data found, redirecting to auth page");
    navigate(`/auth/${publicId}`);
    return null;
  }

  // Handle loading state
  if (isLoading) {
    return <PublicAgentLoading />;
  }

  // Handle error state
  if (error || !agent) {
    return <PublicAgentError error={error} isEmbedded={isEmbedded} />;
  }

  const brandColor = organization?.brand_color || "#060520";

  const handleError = (errorMessage: string) => {
    toast({
      variant: "destructive",
      title: "Error",
      description: errorMessage || "Something went wrong. Please try again."
    });
  };

  // Use appropriate class to ensure proper height based on device and embed status
  const containerClass = "h-full"; // Simplified - let child components handle responsiveness

  return (
    <PublicAgentLayout 
      brandColor={brandColor} 
      isEmbedded={isEmbedded}
    >
      <div className={containerClass}>
        <AgentPreviewTab 
          agent={agent} 
          organization={organization}
          isPublic={true}
          onError={handleError}
          brandColor={brandColor}
          hideHeader={hideHeader}
          isMobile={isMobile || isEmbedded}
          userInfo={userInfo}
        />
      </div>
    </PublicAgentLayout>
  );
}

export default PublicAgentChat;
