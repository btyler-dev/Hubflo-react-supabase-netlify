
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";

const PublicAgentChat = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [organization, setOrganization] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  useEffect(() => {
    const fetchAgentAndOrganization = async () => {
      if (!publicId) {
        setError("No agent ID provided");
        setIsLoading(false);
        return;
      }

      try {
        // Fetch the agent using the public_id
        console.log("Fetching agent with public_id:", publicId);
        const { data: agentData, error: agentError } = await supabase
          .from("agents")
          .select("*, organization_id")
          .eq("public_id", publicId)
          .eq("is_active", true)
          .maybeSingle();

        if (agentError) {
          console.error("Error fetching agent:", agentError);
          throw new Error("Agent not found");
        }

        if (!agentData) {
          console.error("No agent found with public_id:", publicId);
          throw new Error("Agent not found or inactive");
        }

        console.log("Found agent:", agentData);
        setAgent(agentData);

        // Fetch the organization data
        if (agentData.organization_id) {
          try {
            const { data: orgData, error: orgError } = await supabase
              .from("organizations")
              .select("name, logo_url, brand_color")
              .eq("id", agentData.organization_id)
              .maybeSingle();

            if (orgError) {
              console.error("Error fetching organization:", orgError);
              // Continue without organization data
            } else if (orgData) {
              console.log("Found organization:", orgData);
              setOrganization(orgData);
            } else {
              console.warn("Organization not found for id:", agentData.organization_id);
            }
          } catch (orgErr) {
            console.error("Exception fetching organization:", orgErr);
            // Continue without organization data
          }
        }
      } catch (err: any) {
        console.error("Error in fetchAgentAndOrganization:", err);
        setError(err.message || "Failed to load the requested agent");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAgentAndOrganization();
  }, [publicId]);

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
          <Button onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </div>
    );
  }

  // Apply organization branding if available
  let customStyles = {};
  let bgColor = "bg-background";
  
  if (organization?.brand_color) {
    const primaryColor = organization.brand_color;
    const primaryForeground = organization.brand_color === "#ffffff" || organization.brand_color === "#fff" ? "#000000" : "#ffffff";
    const brandColorWithOpacity = organization.brand_color + "14"; // Adding 8% opacity (14 in hex)
    
    customStyles = {
      "--primary": primaryColor,
      "--primary-foreground": primaryForeground,
      backgroundColor: brandColorWithOpacity
    } as React.CSSProperties;
    
    bgColor = "";
  }

  // This function will handle capturing any errors from the AgentPreviewTab component
  const handleError = (errorMessage: string) => {
    toast({
      variant: "destructive",
      title: "Error",
      description: errorMessage || "Something went wrong. Please try again."
    });
  };

  return (
    <div 
      style={customStyles} 
      className={`min-h-screen ${bgColor} flex flex-col items-center justify-center p-4`}
    >
      <div 
        className={`
          bg-white rounded-xl shadow-lg overflow-hidden 
          ${isMobile ? 'w-full max-w-full' : 'w-full max-w-4xl'}
          flex flex-col h-[calc(100vh-2rem)]
        `}
      >
        {/* Header with organization branding */}
        <div className="bg-primary text-primary-foreground p-4 flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-primary-foreground hover:bg-primary/90"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          
          <div className="flex items-center gap-3 flex-1">
            {organization?.logo_url && (
              <img 
                src={organization.logo_url} 
                alt={organization.name} 
                className="h-10 w-10 object-contain rounded-full bg-white p-1"
              />
            )}
            <div>
              <h2 className="font-bold text-lg">{organization?.name || agent.agent_name || agent.title}</h2>
              <p className="text-xs opacity-90">Online now</p>
            </div>
          </div>
        </div>
        
        {/* Chat content area */}
        <div className="flex-1 overflow-hidden">
          <AgentPreviewTab 
            agent={agent} 
            organization={organization}
            isPublic={true}
            onError={handleError}
          />
        </div>
      </div>
    </div>
  );
}

export default PublicAgentChat;
