import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";

const PublicAgentChat = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [searchParams] = useSearchParams();
  const isEmbedded = searchParams.get('embed') === 'true';
  const [agent, setAgent] = useState<any>(null);
  const [organization, setOrganization] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<{ name?: string; email?: string } | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  useEffect(() => {
    const fetchAgentAndOrganization = async () => {
      console.log("PublicAgentChat: Received publicId parameter:", publicId);
      
      if (!publicId) {
        console.error("PublicAgentChat: Missing publicId parameter in URL");
        setError("No agent ID provided");
        setIsLoading(false);
        return;
      }
      
      // Check if user info is available in localStorage
      const savedUserData = localStorage.getItem(`agent_chat_user_${publicId}`);
      if (!savedUserData && !isEmbedded) {
        console.log("No user data found, redirecting to auth page");
        navigate(`/auth/${publicId}`);
        return;
      } else if (savedUserData) {
        try {
          const parsedUserData = JSON.parse(savedUserData);
          console.log("Found saved user data:", parsedUserData);
          setUserInfo(parsedUserData);
        } catch (error) {
          console.error("Error parsing saved user data:", error);
        }
      }

      try {
        console.log("Fetching agent with public_id:", publicId);
        
        // Use the Edge Function instead to ensure the same behavior as the API endpoint
        const { data, error: functionError } = await supabase.functions.invoke('get-public-agent', {
          body: { publicId }
        });
        
        if (functionError) {
          console.error("Error from Edge Function:", functionError);
          throw new Error(functionError.message || "Failed to fetch agent details");
        }
        
        if (!data || !data.agent) {
          console.error("Invalid response from Edge Function:", data);
          throw new Error("Agent not found or inactive");
        }
        
        console.log("Found agent:", data.agent);
        setAgent(data.agent);
        
        if (data.organization) {
          console.log("Found organization:", data.organization);
          setOrganization(data.organization);
        }
      } catch (err: any) {
        console.error("Error in fetchAgentAndOrganization:", err);
        setError(err.message || "Failed to load the requested agent");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAgentAndOrganization();
  }, [publicId, navigate, isEmbedded]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading agent...</p>
        </div>
      </div>
    );
  }

  if (error || !agent) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md mx-auto text-center space-y-4">
          <h1 className="text-2xl font-bold">Agent Not Found</h1>
          <p className="text-muted-foreground">
            {error || "The agent you're looking for doesn't exist or has been deactivated."}
          </p>
          {!isEmbedded && (
            <button 
              onClick={() => navigate("/")}
              className="bg-[#060520] text-white px-4 py-2 rounded hover:bg-[#060520]/90"
            >
              Go Home
            </button>
          )}
        </div>
      </div>
    );
  }

  const brandColor = organization?.brand_color || "#060520";
  console.log("Using brand color in PublicAgentChat:", brandColor);
  
  const brandOpacityColor = `${brandColor}17`;
  
  const customStyles = {
    "--primary": brandColor,
    "--primary-foreground": (brandColor === "#ffffff" || brandColor === "#fff") 
      ? "#000000" 
      : "#ffffff"
  } as React.CSSProperties;

  const handleError = (errorMessage: string) => {
    toast({
      variant: "destructive",
      title: "Error",
      description: errorMessage || "Something went wrong. Please try again."
    });
  };

  if (isEmbedded) {
    return (
      <div 
        style={customStyles}
        className="w-full h-full flex flex-col bg-white overflow-hidden"
      >
        <AgentPreviewTab 
          agent={agent} 
          organization={organization}
          isPublic={true}
          onError={handleError}
          brandColor={brandColor}
          hideHeader={true}
          isMobile={isMobile}
          userInfo={userInfo}
        />
      </div>
    );
  }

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
        <AgentPreviewTab 
          agent={agent} 
          organization={organization}
          isPublic={true}
          onError={handleError}
          brandColor={brandColor}
          isMobile={isMobile}
          userInfo={userInfo}
        />
      </div>
    </div>
  );
}

export default PublicAgentChat;
