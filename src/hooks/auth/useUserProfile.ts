
import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export function useUserProfile(user: User | null) {
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [organization, setOrganization] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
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
      return data;
    } catch (error) {
      console.error('Unexpected error fetching profile:', error);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (!user) {
      setUserProfile(null);
      setOrganization(null);
      setIsLoading(false);
      return;
    }
    
    console.log("Refreshing profile for user:", user.id);
    setIsLoading(true);
    
    try {
      const profile = await fetchProfile(user.id);
      
      if (profile) {
        console.log("Setting user profile:", profile);
        setUserProfile(profile);
        
        // Handle organization data
        if (profile.organizations) {
          console.log("Setting organization from profile.organizations:", profile.organizations);
          setOrganization(profile.organizations);
        } else if (profile.organization_id) {
          console.log("Organization ID found, fetching separately:", profile.organization_id);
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
              setOrganization(null);
            } else if (orgData) {
              console.log("Setting organization from separate query:", orgData);
              setOrganization(orgData);
            } else {
              console.log("Organization not found for ID:", profile.organization_id);
              setOrganization(null);
            }
          } catch (err) {
            console.error("Error fetching organization details:", err);
            setOrganization(null);
          }
        } else {
          console.log("No organization found for user");
          setOrganization(null);
        }
      } else {
        console.log("No profile found for user");
        setUserProfile(null);
        setOrganization(null);
      }
    } catch (error) {
      console.error("Error refreshing profile:", error);
      setUserProfile(null);
      setOrganization(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Effect to refresh profile when user changes
  useEffect(() => {
    console.log("User state changed:", user ? `User ${user.id} present` : "No user");
    if (user) {
      refreshProfile();
    } else {
      setUserProfile(null);
      setOrganization(null);
      setIsLoading(false);
    }
  }, [user?.id]); // Only refresh when user ID changes

  return { userProfile, organization, refreshProfile, isLoading };
}
