// Organization data processor module
// Handles updating organization data in the database

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';
import { ExtractedBrandData } from './branddev.ts';

export interface ProcessorResponse {
  success: boolean;
  updated_fields?: string[];
  data?: any;
  error?: string;
}

/**
 * Update organization with brand data
 */
export async function updateOrganizationWithBrandData(
  organizationId: string,
  brandData: ExtractedBrandData
): Promise<ProcessorResponse> {
  console.log(`Updating organization ${organizationId} with brand data`);
  
  try {
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error("Missing Supabase environment variables");
      // Set ERROR status for missing configuration
      await updateFetchStatus(organizationId, "ERROR");
      return { success: false, error: "Missing Supabase configuration" };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // First get the current organization data to merge contact_info
    const { data: currentOrg, error: fetchError } = await supabase
      .from('organizations')
      .select('contact_info')
      .eq('id', organizationId)
      .single();

    if (fetchError) {
      console.error("Error fetching current organization:", fetchError);
      await updateFetchStatus(organizationId, "ERROR");
      return { success: false, error: `Error fetching organization: ${fetchError.message}` };
    }

    // Merge contact_info with existing data
    const existingContactInfo = currentOrg?.contact_info || {};
    const updatedContactInfo = { ...existingContactInfo };
    
    if (brandData.contact_info?.email) {
      updatedContactInfo.email = brandData.contact_info.email;
    }
    if (brandData.contact_info?.phone) {
      updatedContactInfo.phone = brandData.contact_info.phone;
    }

    console.log("Contact info being updated:", updatedContactInfo);

    // Prepare update data - only include fields that have values
    const updateData: any = {
      ai_information_fetch_status: "SUCCESS" // Set success status
    };

    if (brandData.brand_color) updateData.brand_color = brandData.brand_color;
    if (brandData.country) updateData.country = brandData.country;
    if (brandData.banner_url) updateData.banner_url = brandData.banner_url;
    if (brandData.logo_url) updateData.logo_url = brandData.logo_url;
    if (brandData.business_overview) updateData.business_overview = brandData.business_overview;
    if (Object.keys(updatedContactInfo).length > 0) updateData.contact_info = updatedContactInfo;

    console.log("Update data:", updateData);

    // Update the organization
    const { data, error } = await supabase
      .from('organizations')
      .update(updateData)
      .eq('id', organizationId)
      .select()
      .single();

    if (error) {
      console.error("Error updating organization:", error);
      await updateFetchStatus(organizationId, "ERROR");
      return { success: false, error: `Error updating organization: ${error.message}` };
    }

    console.log("Organization updated successfully:", data);
    return { success: true, data };

  } catch (error) {
    console.error("Error in updateOrganizationWithBrandData:", error);
    await updateFetchStatus(organizationId, "ERROR");
    return { success: false, error: error.message };
  }
}

// Helper function to update fetch status
async function updateFetchStatus(organizationId: string, status: "SUCCESS" | "ERROR") {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error("Missing Supabase environment variables for status update");
      return;
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
    
    const { error } = await supabase
      .from('organizations')
      .update({ ai_information_fetch_status: status })
      .eq('id', organizationId);

    if (error) {
      console.error("Error updating fetch status:", error);
    } else {
      console.log(`AI information fetch status updated to: ${status}`);
    }
  } catch (error) {
    console.error("Error in updateFetchStatus:", error);
  }
}

/**
 * Get organization by ID to validate it exists
 */
export async function getOrganization(organizationId: string) {
  console.log(`Fetching organization ${organizationId}`);
  
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error("Missing Supabase environment variables");
      return { success: false, error: "Missing Supabase configuration" };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    const { data, error } = await supabase
      .from('organizations')
      .select('id, name, website')
      .eq('id', organizationId)
      .single();

    if (error) {
      console.error("Error fetching organization:", error);
      return { success: false, error: error.message };
    }

    if (!data) {
      console.error("Organization not found");
      return { success: false, error: "Organization not found" };
    }

    return { success: true, data };

  } catch (error) {
    console.error(`Error fetching organization: ${error instanceof Error ? error.message : error}`);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to fetch organization" 
    };
  }
} 