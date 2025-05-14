import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface UserInfo {
  name?: string;
  email?: string;
  phone?: string;
  pre_session_fields?: Record<string, string>;
}

export const usePublicAgentAuth = (
  publicId: string | undefined,
  isEmbedded: boolean
) => {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [agentChatUserId, setAgentChatUserId] = useState<string | null>(null);
  const [agentData, setAgentData] = useState<any>(null);
  const [requirePhoneNumber, setRequirePhoneNumber] = useState<boolean>(false);
  const [needsReauthentication, setNeedsReauthentication] = useState<boolean>(false);

  // First, fetch the agent to check if phone is required
  useEffect(() => {
    const fetchAgent = async () => {
      if (!publicId) return;

      try {
        const { data, error } = await supabase
          .from("agents")
          .select("contact_info")
          .eq("public_id", publicId)
          .single();

        if (error) {
          console.error("Error fetching agent:", error);
          return;
        }

        setAgentData(data);
        
        // Check if phone number is required
        const contactInfo = data?.contact_info as Record<string, unknown> || {};
        setRequirePhoneNumber(contactInfo.requirePhoneNumber === true);
        console.log("Phone number required:", contactInfo.requirePhoneNumber === true);
      } catch (error) {
        console.error("Error in fetchAgent:", error);
      }
    };

    fetchAgent();
  }, [publicId]);

  // This effect depends on requirePhoneNumber being set from the previous effect
  useEffect(() => {
    if (!publicId) return;

    // Check if user info is available in localStorage
    const savedUserData = localStorage.getItem(`agent_chat_user_${publicId}`);

    if (savedUserData) {
      try {
        const parsedUserData = JSON.parse(savedUserData);
        console.log("Found saved user data:", parsedUserData);
        
        // Check if phone is required but missing from saved data
        if (requirePhoneNumber && !parsedUserData.phone) {
          console.log("Phone required but not found in saved data. Will need to reauthenticate.");
          setNeedsReauthentication(true);
          // Don't set userInfo to force reauthentication
        } else {
          setUserInfo(parsedUserData);
        }

        // If we have a saved agent_chat_user_id, set that too
        const savedUserId = localStorage.getItem(
          `agent_chat_user_id_${publicId}`
        );
        if (savedUserId) {
          setAgentChatUserId(savedUserId);
        }
      } catch (error) {
        console.error("Error parsing saved user data:", error);
      }
    }
  }, [publicId, requirePhoneNumber]);

  // Determine if authentication is required
  // If phone is required but not provided, consider user as not authenticated
  const needsAuth = !isEmbedded && 
    (!userInfo || needsReauthentication);

  // Add a function to save user info
  const saveUserInfo = async (data: UserInfo) => {
    if (!publicId) return false;

    // If phone is required but not provided, reject the save
    if (requirePhoneNumber && !data.phone) {
      console.error("Phone number is required but not provided");
      return false;
    }

    try {
      // Save to state - clear reauthentication flag
      setUserInfo(data);
      setNeedsReauthentication(false);

      // Save to localStorage
      localStorage.setItem(`agent_chat_user_${publicId}`, JSON.stringify(data));

      // Save to Supabase - first check if we already have a user ID
      let userId = agentChatUserId;

      if (!userId) {
        // Create a new agent_chat_user record
        const { data: newUser, error } = await supabase
          .from("agent_chat_users")
          .insert({
            name: data.name || "Anonymous User",
            email: data.email || null,
            phone: data.phone || null,
            is_anonymous: true,
            pre_session_fields: data.pre_session_fields || {},
            created_by_email: data.email || null
          })
          .select()
          .single();

        if (error) {
          console.error("Error creating agent_chat_user:", error);
          return false;
        }

        userId = newUser.id;
        setAgentChatUserId(userId);

        // Save the user ID to localStorage for future sessions
        localStorage.setItem(`agent_chat_user_id_${publicId}`, userId);
      } else {
        // Update existing agent_chat_user record
        const { error } = await supabase
          .from("agent_chat_users")
          .update({
            name: data.name || "Anonymous User",
            email: data.email || null,
            phone: data.phone || null,
            pre_session_fields: data.pre_session_fields || {},
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId);

        if (error) {
          console.error("Error updating agent_chat_user:", error);
          return false;
        }
      }

      console.log("User data saved successfully to Supabase:", data);
      return true;
    } catch (error) {
      console.error("Error saving user data:", error);
      return false;
    }
  };

  return { 
    userInfo, 
    needsAuth, 
    saveUserInfo, 
    agentChatUserId,
    requirePhoneNumber
  };
};
