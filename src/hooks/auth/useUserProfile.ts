
import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export function useUserProfile(user: User | null) {
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [organization, setOrganization] = useState<any | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isLoadingOrganization, setIsLoadingOrganization] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [retryDelay, setRetryDelay] = useState(1000); // Start with 1s delay
  const { toast } = useToast();

  const fetchProfile = async (userId: string) => {
    try {
      setIsLoadingProfile(true);
      console.log("Fetching profile for user:", userId);
      
      // First try to get the profile with the organization joined
      const { data, error } = await supabase
        .from('profiles')
        .select('*, organizations(*)')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        throw error;
      }

      console.log("Profile data:", data);
      return data;
    } catch (error) {
      console.error('Unexpected error fetching profile:', error);
      throw error;
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const fetchOrganization = async (orgId: string) => {
    try {
      setIsLoadingOrganization(true);
      console.log("Fetching organization with ID:", orgId);
      
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', orgId)
        .maybeSingle();
        
      if (error) {
        console.error('Error fetching organization:', error);
        throw error;
      }
      
      return data;
    } catch (error) {
      console.error("Error fetching organization details:", error);
      throw error;
    } finally {
      setIsLoadingOrganization(false);
    }
  };

  const refreshProfile = async () => {
    if (!user) {
      setUserProfile(null);
      setOrganization(null);
      return;
    }
    
    try {
      let profile = null;
      try {
        profile = await fetchProfile(user.id);
      } catch (error: any) {
        // If we've retried less than 3 times, schedule a retry with exponential backoff
        if (retryCount < 3) {
          console.log(`Retrying profile fetch in ${retryDelay}ms (attempt ${retryCount + 1})`);
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
            setRetryDelay(prev => prev * 2); // Exponential backoff
            refreshProfile();
          }, retryDelay);
          return;
        } else {
          // Reset retry counter after max attempts
          setRetryCount(0);
          setRetryDelay(1000);
          throw error;
        }
      }
      
      if (profile) {
        setUserProfile(profile);
        
        // Check if organization data is available in the joined query result
        if (profile.organizations) {
          console.log("Setting organization from profile.organizations:", profile.organizations);
          setOrganization(profile.organizations);
        } else if (profile.organization_id) {
          // If we have an organization_id but no joined organization data,
          // fetch the organization separately
          try {
            const orgData = await fetchOrganization(profile.organization_id);
            
            if (orgData) {
              console.log("Setting organization from separate query:", orgData);
              setOrganization(orgData);
            } else {
              console.log("No organization found with ID:", profile.organization_id);
              setOrganization(null);
            }
          } catch (err) {
            console.error("Error fetching organization details:", err);
            setOrganization(null);
            
            // If we've retried less than 3 times, schedule a retry with exponential backoff
            if (retryCount < 3) {
              console.log(`Retrying organization fetch in ${retryDelay}ms (attempt ${retryCount + 1})`);
              setTimeout(() => {
                setRetryCount(prev => prev + 1);
                setRetryDelay(prev => prev * 2); // Exponential backoff
                refreshProfile();
              }, retryDelay);
              return;
            } else {
              // Reset retry counter after max attempts
              setRetryCount(0);
              setRetryDelay(1000);
            }
          }
        } else {
          console.log("No organization_id found in profile");
          setOrganization(null);
        }
      } else {
        console.log("No profile data returned for user:", user.id);
        setUserProfile(null);
        setOrganization(null);
      }
    } catch (error: any) {
      console.error("Error refreshing profile:", error);
      toast({
        variant: "destructive",
        title: "Error loading profile",
        description: error.message || "Failed to load user profile or organization"
      });
      setUserProfile(null);
      setOrganization(null);
    }
  };

  useEffect(() => {
    if (user) {
      // Reset retry counter when user changes
      setRetryCount(0);
      setRetryDelay(1000);
      refreshProfile();
    } else {
      setUserProfile(null);
      setOrganization(null);
    }
  }, [user]);

  const isLoading = isLoadingProfile || isLoadingOrganization;

  return { userProfile, organization, refreshProfile, isLoading };
}
