
import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export function useUserProfile(user: User | null) {
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [organization, setOrganization] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchProfile = async (userId: string) => {
    try {
      setIsLoading(true);
      console.log("Fetching profile for user:", userId);
      
      // First try to get the profile with the organization joined
      const { data, error } = await supabase
        .from('profiles')
        .select('*, organizations(*)')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return null;
      }

      console.log("Profile data:", data);
      
      // If profile exists but has no organization, check if we need to create one
      if (data && !data.organization_id && !data.organizations) {
        console.log("User has no organization, checking if we need to redirect to setup");
        // We'll handle organization setup in the AuthContext
      }
      
      return data;
    } catch (error) {
      console.error('Unexpected error fetching profile:', error);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      const profile = await fetchProfile(user.id);
      setUserProfile(profile);
      
      if (profile?.organizations) {
        console.log("Setting organization from profile:", profile.organizations);
        setOrganization(profile.organizations);
      } else if (profile?.organization_id) {
        // If we have an organization_id but no joined organization data,
        // fetch the organization separately
        try {
          const { data: orgData, error: orgError } = await supabase
            .from('organizations')
            .select('*')
            .eq('id', profile.organization_id)
            .single();
            
          if (orgError) {
            console.error('Error fetching organization:', orgError);
          } else if (orgData) {
            console.log("Setting organization from separate query:", orgData);
            setOrganization(orgData);
          }
        } catch (err) {
          console.error("Error fetching organization details:", err);
        }
      } else {
        console.log("No organization found for user");
        setOrganization(null);
      }
    } else {
      setUserProfile(null);
      setOrganization(null);
    }
  };

  useEffect(() => {
    if (user) {
      refreshProfile();
    } else {
      setUserProfile(null);
      setOrganization(null);
    }
  }, [user]);

  return { userProfile, organization, refreshProfile, isLoading };
}
