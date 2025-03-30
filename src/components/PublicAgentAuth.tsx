
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

const PublicAgentAuth = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [organization, setOrganization] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const fetchAgentAndOrganization = async () => {
      console.log("PublicAgentAuth: Received publicId parameter:", publicId);
      
      if (!publicId) {
        console.error("PublicAgentAuth: Missing publicId parameter in URL");
        setError("No agent ID provided");
        setIsLoading(false);
        return;
      }

      try {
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

        if (agentData.organization_id) {
          try {
            console.log("Fetching organization with ID:", agentData.organization_id);
            const { data: orgData, error: orgError } = await supabase
              .rpc('get_organization_by_id', { org_id: agentData.organization_id });

            if (orgError) {
              console.error("Error fetching organization:", orgError);
            } else if (orgData && orgData.length > 0) {
              console.log("Found organization:", orgData[0]);
              setOrganization(orgData[0]);
            } else {
              console.warn("Organization not found for id:", agentData.organization_id);
            }
          } catch (orgErr) {
            console.error("Exception fetching organization:", orgErr);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Save user info to localStorage for the chat page to use
      localStorage.setItem(`agent_chat_user_${publicId}`, JSON.stringify({
        name: name.trim() || "Anonymous User",
        email: email.trim() || undefined
      }));
      
      // Redirect to chat page
      navigate(`/chat/${publicId}`);
    } catch (error: any) {
      console.error("Error saving user information:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save your information. Please try again."
      });
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    // Save anonymous user to localStorage
    localStorage.setItem(`agent_chat_user_${publicId}`, JSON.stringify({
      name: "Anonymous User",
      email: undefined
    }));
    
    // Redirect to chat page
    navigate(`/chat/${publicId}`);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading...</p>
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
          <button 
            onClick={() => navigate("/")}
            className="bg-[#060520] text-white px-4 py-2 rounded hover:bg-[#060520]/90"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const brandColor = organization?.brand_color || "#060520";
  const brandOpacityColor = `${brandColor}17`;
  
  const customStyles = {
    "--primary": brandColor,
    "--primary-foreground": (brandColor === "#ffffff" || brandColor === "#fff") 
      ? "#000000" 
      : "#ffffff"
  } as React.CSSProperties;

  return (
    <div 
      style={{
        ...customStyles,
        backgroundColor: brandOpacityColor
      }}
      className="min-h-screen flex flex-col items-center justify-center p-4"
    >
      <div className="bg-white rounded-xl shadow-lg overflow-hidden w-full max-w-md">
        {/* Header */}
        <div 
          className="p-4 flex items-center gap-3"
          style={{ backgroundColor: brandColor, color: brandColor === "#ffffff" ? "#000000" : "#ffffff" }}
        >
          <Avatar className="h-10 w-10">
            <AvatarImage src={organization?.logo_url || agent?.avatar_url} alt={organization?.name || agent?.title} />
            <AvatarFallback style={{ backgroundColor: brandColor }}>
              {(organization?.name || agent?.title || "A").substring(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-semibold">{agent.title}</h2>
            {organization && <p className="text-sm opacity-90">{organization.name}</p>}
          </div>
        </div>
        
        {/* Banner if available */}
        {organization?.banner_url && (
          <div className="w-full h-32 overflow-hidden">
            <img 
              src={organization.banner_url} 
              alt={`${organization.name} banner`}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        
        {/* Form */}
        <div className="p-6">
          <h3 className="text-xl font-medium mb-4">Before we start chatting...</h3>
          <p className="text-muted-foreground mb-6">Please provide your information to continue to the chat.</p>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Your name</Label>
              <Input
                id="name"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Your email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleSkip}
                className="flex-1"
                disabled={isSubmitting}
              >
                Skip
              </Button>
              
              <Button 
                type="submit" 
                className="flex-1"
                disabled={isSubmitting}
                style={{
                  backgroundColor: brandColor,
                  color: brandColor === "#ffffff" ? "#000000" : "#ffffff"
                }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Please wait
                  </>
                ) : (
                  "Start Chatting"
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PublicAgentAuth;
