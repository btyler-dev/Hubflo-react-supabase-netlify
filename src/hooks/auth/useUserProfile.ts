
import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export function useUserProfile(user: User | null) {
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [organization, setOrganization] = useState<any | null>(null);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*, organizations(*)')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Unexpected error fetching profile:', error);
      return null;
    }
  };

  const refreshProfile = async () => {
    if (user) {
      const profile = await fetchProfile(user.id);
      setUserProfile(profile);
      
      if (profile?.organizations) {
        setOrganization(profile.organizations);
      } else {
        setOrganization(null);
      }
    }
  };

  useEffect(() => {
    if (user) {
      // Use setTimeout to prevent recursion issues with Supabase client
      setTimeout(async () => {
        const profile = await fetchProfile(user.id);
        setUserProfile(profile);
        
        if (profile?.organizations) {
          setOrganization(profile.organizations);
        } else {
          setOrganization(null);
        }
      }, 0);
    } else {
      setUserProfile(null);
      setOrganization(null);
    }
  }, [user]);

  return { userProfile, organization, refreshProfile };
}
