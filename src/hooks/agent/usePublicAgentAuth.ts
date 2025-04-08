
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
  
  return { userInfo, needsAuth };
};
