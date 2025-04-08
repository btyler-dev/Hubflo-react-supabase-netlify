
import { useState, useEffect } from 'react';

interface UserInfo {
  name?: string;
  email?: string;
}

export const usePublicAgentAuth = (publicId: string | undefined, isEmbedded: boolean) => {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  useEffect(() => {
    if (!publicId) return;
    
    // Check if user info is available in localStorage
    const savedUserData = localStorage.getItem(`agent_chat_user_${publicId}`);
    
    if (savedUserData) {
      try {
        const parsedUserData = JSON.parse(savedUserData);
        console.log("Found saved user data:", parsedUserData);
        setUserInfo(parsedUserData);
      } catch (error) {
        console.error("Error parsing saved user data:", error);
      }
    }
  }, [publicId]);

  // Determine if authentication is required
  const needsAuth = !isEmbedded && !userInfo;
  
  // Add a function to save user info
  const saveUserInfo = (data: UserInfo) => {
    if (!publicId) return;
    
    try {
      // Save to state
      setUserInfo(data);
      
      // Save to localStorage
      localStorage.setItem(`agent_chat_user_${publicId}`, JSON.stringify(data));
      console.log("User data saved successfully:", data);
      return true;
    } catch (error) {
      console.error("Error saving user data:", error);
      return false;
    }
  };
  
  return { userInfo, needsAuth, saveUserInfo };
};
