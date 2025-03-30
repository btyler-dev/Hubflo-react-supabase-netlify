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
    console.log("[PublicAgentChat] Component mounted with publicId:", publicId);
    
    if (publicId) {
      // Check local storage for conversation data
      const storedConversationId = localStorage.getItem(`public_chat_${publicId}`);
      const storedMessageCount = localStorage.getItem(`public_chat_${publicId}_message_count`);
      
      console.log("[PublicAgentChat] Initial localStorage state:", {
        publicId,
        storedConversationId,
        storedMessageCount,
        storageKey: `public_chat_${publicId}`
      });
    }
  }, [publicId]);

  useEffect(() => {
    const fetchAgentAndOrganization = async () => {
      console.log("[PublicAgentChat] Fetching agent and organization with publicId:", publicId);
      
      if (!publicId) {
        console.error("[PublicAgentChat] Missing publicId parameter in URL");
        setError("No agent ID provided");
        setIsLoading(false);
        return;
      }
      
      // Check if user info is available in localStorage
      const savedUserData = localStorage.getItem(`agent_chat_user_${publicId}`);
      if (!savedUserData && !isEmbedded) {
        console.log("[PublicAgentChat] No user data found, redirecting to auth page");
        navigate(`/auth/${publicId}`);
        return;
      } else if (savedUserData) {
        try {
          const parsedUserData = JSON.parse(savedUserData);
          console.log("[PublicAgentChat] Found saved user data:", parsedUserData);
          setUserInfo(parsedUserData);
        } catch (error) {
          console.error("[PublicAgentChat] Error parsing saved user data:", error);
        }
      }

      try {
        console.log("[PublicAgentChat] Fetching agent with public_id:", publicId);
        const { data: agentData, error: agentError } = await supabase
          .from("agents")
          .select("*, organization_id")
          .eq("public_id", publicId)
          .eq("is_active", true)
          .maybeSingle();

        if (agentError) {
          console.error("[PublicAgentChat] Error fetching agent:", agentError);
          throw new Error("Agent not found");
        }

        if (!agentData) {
          console.error("[PublicAgentChat] No agent found with public_id:", publicId);
          throw new Error("Agent not found or inactive");
        }

        console.log("[PublicAgentChat] Found agent:", agentData);
        setAgent(agentData);

        if (agentData.organization_id) {
          try {
            console.log("[PublicAgentChat] Fetching organization with ID:", agentData.organization_id);
            // For public access, we need to use RPC (stored procedure) since regular select 
            // might be restricted by RLS policies
            const { data: orgData, error: orgError } = await supabase
              .rpc('get_organization_by_id', { org_id: agentData.organization_id });

            if (orgError) {
              console.error("[PublicAgentChat] Error fetching organization:", orgError);
              // Continue without organization data
            } else if (orgData && orgData.length > 0) {
              console.log("[PublicAgentChat] Found organization:", orgData[0]);
              setOrganization(orgData[0]);
            } else {
              console.warn("[PublicAgentChat] Organization not found for id:", agentData.organization_id);
            }
          } catch (orgErr) {
            console.error("[PublicAgentChat] Exception fetching organization:", orgErr);
          }
        }
      } catch (err: any) {
        console.error("[PublicAgentChat] Error in fetchAgentAndOrganization:", err);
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
