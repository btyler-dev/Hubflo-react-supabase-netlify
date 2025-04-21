import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface UserInfo {
  name?: string;
  email?: string;
}

export const usePublicAgentAuth = (
  publicId: string | undefined,
  isEmbedded: boolean
) => {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [agentChatUserId, setAgentChatUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!publicId) return;

    // Check if user info is available in localStorage
    const savedUserData = localStorage.getItem(`agent_chat_user_${publicId}`);

    if (savedUserData) {
      try {
        const parsedUserData = JSON.parse(savedUserData);
        console.log("Found saved user data:", parsedUserData);
        setUserInfo(parsedUserData);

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
  }, [publicId]);

  // Determine if authentication is required
  const needsAuth = !isEmbedded && !userInfo;

  // Add a function to save user info
  const saveUserInfo = async (data: UserInfo) => {
    if (!publicId) return false;

    try {
      // Save to state
      setUserInfo(data);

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
            is_anonymous: true,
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

  return { userInfo, needsAuth, saveUserInfo, agentChatUserId };
};
