
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PublicAgentChat = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [organization, setOrganization] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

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
          .eq("is_active", true);

        if (agentError) {
          console.error("Error fetching agent:", agentError);
          throw new Error("Agent not found");
        }

        if (!agentData || agentData.length === 0) {
          console.error("No agent found with public_id:", publicId);
          throw new Error("Agent not found or inactive");
        }

        // Use the first agent found
        const agent = agentData[0];
        console.log("Found agent:", agent);
        setAgent(agent);

        // Fetch the organization data
        if (agent.organization_id) {
          try {
            const { data: orgData, error: orgError } = await supabase
              .from("organizations")
              .select("name, logo_url, brand_color")
              .eq("id", agent.organization_id)
              .maybeSingle();

            if (orgError) {
              console.error("Error fetching organization:", orgError);
              // Continue without organization data
            } else if (orgData) {
              console.log("Found organization:", orgData);
              setOrganization(orgData);
            } else {
              console.warn("Organization not found for id:", agent.organization_id);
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
  if (organization?.brand_color) {
    customStyles = {
      "--primary": organization.brand_color,
      "--primary-foreground": organization.brand_color === "#ffffff" || organization.brand_color === "#fff" ? "#000000" : "#ffffff"
    } as React.CSSProperties;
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
    <div style={customStyles} className="min-h-screen bg-background">
      {organization?.logo_url && (
        <div className="p-4 flex justify-center">
          <img 
            src={organization.logo_url} 
            alt={organization.name} 
            className="h-12 object-contain"
          />
        </div>
      )}
      
      <AgentPreviewTab 
        agent={agent} 
        organization={organization}
        isPublic={true}
        onError={handleError}
      />
    </div>
  );
};

export default PublicAgentChat;
