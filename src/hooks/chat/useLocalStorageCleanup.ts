
import { useEffect } from 'react';

export const useLocalStorageCleanup = (
  agentPublicId: string | undefined,
  onCleanComplete?: () => void
) => {
  useEffect(() => {
    if (!agentPublicId) return;
    
    const cleanupOldData = () => {
      console.log("[useLocalStorageCleanup] Checking for stale data in localStorage for agent:", agentPublicId);
      
      // List of known keys we use for public chats
      const keysToCheck = [
        `public_chat_${agentPublicId}`,
        `public_chat_${agentPublicId}_message_count`,
        `agent_chat_user_${agentPublicId}`
      ];
      
      // Check each key to see if it exists and has valid data
      for (const key of keysToCheck) {
        const value = localStorage.getItem(key);
        
        if (value === null || value === undefined || value === '') {
          console.log(`[useLocalStorageCleanup] Key "${key}" is missing or empty`);
        } else if (key.endsWith('message_count') && parseInt(value) === 0) {
          console.log(`[useLocalStorageCleanup] Message count is 0, clearing key "${key}"`);
          localStorage.removeItem(key);
        } else {
          console.log(`[useLocalStorageCleanup] Key "${key}" has value:`, value);
          
          // Special case for conversation ID - validate format
          if (key.startsWith('public_chat_') && !key.includes('message_count')) {
            const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
            if (!isValidUUID) {
              console.warn(`[useLocalStorageCleanup] Invalid conversation ID format for "${key}", clearing`);
              localStorage.removeItem(key);
            }
          }
        }
      }
      
      // Look for any public_chat keys that no longer have a matching agent
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('public_chat_') && !key.includes(agentPublicId) && !key.includes('message_count')) {
          console.log(`[useLocalStorageCleanup] Found potential stale key: "${key}"`);
        }
      }
      
      if (onCleanComplete) {
        onCleanComplete();
      }
    };
    
    // Run the cleanup
    cleanupOldData();
  }, [agentPublicId, onCleanComplete]);
};
