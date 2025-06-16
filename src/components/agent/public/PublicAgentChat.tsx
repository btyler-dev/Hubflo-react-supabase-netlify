import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import PublicAgentAPI from "@/components/api/PublicAgentAPI";
import { PublicAgentError } from "./PublicAgentError";
import { PublicAgentLoading } from "./PublicAgentLoading";
import { usePublicAgentAuth } from "@/hooks/agent/usePublicAgentAuth";
import PublicAgentAuthForm from "./PublicAgentAuthForm";
import AgentPreviewTab from "@/components/agent/tabs/AgentPreviewTab";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";

interface PublicAgentChatProps {
  isEmbedded?: boolean;
}

const PublicAgentChat: React.FC<PublicAgentChatProps> = ({
  isEmbedded = false,
}) => {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  const [agentData, setAgentData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const { userInfo, needsAuth, saveUserInfo, agentChatUserId } =
    usePublicAgentAuth(publicId, isEmbedded);

  // Prevent immediate navigation after form submission
  const [formSubmitted, setFormSubmitted] = useState(false);
  const delayedNavigationTimer = useRef<number | null>(null);

  // Add effect to force localStorage synchronization after form submission
  useEffect(() => {
    if (formSubmitted) {
      console.log(
        "🔄 Form was submitted, state changed. Checking localStorage...",
      );
      const lsData = localStorage.getItem(`agent_chat_user_${publicId}`);
      console.log("📋 Current localStorage:", lsData);

      // Clear any existing timer
      if (delayedNavigationTimer.current) {
        window.clearTimeout(delayedNavigationTimer.current);
      }

      // Reset state after a short delay to allow navigation
      delayedNavigationTimer.current = window.setTimeout(() => {
        console.log(
          "⏱️ Delayed navigation timer expired, resetting formSubmitted state",
        );
        setFormSubmitted(false);
      }, 1000); // 1 second delay

      return () => {
        if (delayedNavigationTimer.current) {
          window.clearTimeout(delayedNavigationTimer.current);
        }
      };
    }
  }, [formSubmitted, publicId]);

  const handleAgentData = (data: any) => {
    if (data.error) {
      setError(data.error.message || "Failed to load agent");
    } else {
      console.log("PublicAgentChat: Received agent data", {
        agentId: data.agent?.id,
        publicId: data.agent?.public_id,
        title: data.agent?.title,
      });
      setAgentData(data);
    }
    setLoading(false);
  };

  const handleAuthFormSubmit = async (formData: any) => {
    try {
      console.log(
        "🚀 PublicAgentChat: handleAuthFormSubmit called with form data:",
        {
          ...formData,
          pre_session_fields: formData.pre_session_fields
            ? "Exists with keys: " +
              Object.keys(formData.pre_session_fields).join(", ")
            : "Missing",
        },
      );

      console.log("🚀 FULL FORM DATA:", JSON.stringify(formData, null, 2));

      const saved = await saveUserInfo(formData);
      console.log("✅ saveUserInfo returned:", saved);

      // Deliberately delay the response to ensure localStorage has time to update
      console.log("⏱️ Adding small delay for stability...");
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Verify localStorage directly after the delay
      const lsData = localStorage.getItem(`agent_chat_user_${publicId}`);
      console.log("🔍 After delay, localStorage contains:", lsData);

      if (lsData) {
        try {
          const parsed = JSON.parse(lsData);
          console.log("🔍 Parsed localStorage data:", JSON.stringify(parsed));
          console.log(
            "🔍 pre_session_fields in localStorage?",
            parsed.pre_session_fields ? "YES" : "NO",
          );
          if (parsed.pre_session_fields) {
            console.log(
              "🔍 pre_session_fields keys:",
              Object.keys(parsed.pre_session_fields),
            );
          }
        } catch (e) {
          console.error("⚠️ Error parsing localStorage:", e);
        }
      }

      if (!saved) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to save your information. Please try again.",
        });
      } else {
        console.log("✅ Form submission complete and successful!");
        // Set flag to prevent immediate navigation
        setFormSubmitted(true);
      }
    } catch (error) {
      console.error("❌ Error in handleAuthFormSubmit:", error);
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
      navigate("/");
    }
  };

  if (loading) {
    return <PublicAgentLoading />;
  }

  if (error) {
    return <PublicAgentError error={error} isEmbedded={isEmbedded} />;
  }

  // Update the conditional rendering to prevent flashing if form just submitted
  if (needsAuth && !formSubmitted) {
    console.log("PublicAgentChat: Showing auth form with agent data", {
      agentId: agentData?.agent?.id,
      formFields: agentData?.agent?.form_fields
        ? "Has form_fields"
        : "No form_fields",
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

  // Fix the linter error in the userInfo typing
  const userInfoWithId = {
    ...(userInfo || {}),
    id: agentChatUserId,
  };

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
            description:
              errorMessage || "Something went wrong. Please try again.",
          });
        }}
        brandColor={agentData.organization?.brand_color || "#060520"}
        hideHeader={shouldHideHeader}
        isMobile={isMobile}
        userInfo={userInfoWithId}
      />
    </div>
  );
};

// We need to wrap this component with PublicAgentAPI
const PublicAgentChatWithAPI: React.FC<PublicAgentChatProps> = (props) => {
  return (
    <PublicAgentAPI
      onData={(data) =>
        console.log("PublicAgentAPI provided data", {
          hasAgent: !!data?.agent,
          agentId: data?.agent?.id,
          publicId: data?.agent?.public_id,
        })
      }
    >
      <PublicAgentChat {...props} />
    </PublicAgentAPI>
  );
};

export default PublicAgentChatWithAPI;
