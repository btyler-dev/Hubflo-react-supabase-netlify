// Organization data processor module
// Handles updating organization data in the database

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';
import { ExtractedBrandData } from './brandfetch.ts';

export interface ProcessorResponse {
  success: boolean;
  updated_fields?: string[];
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
      return { success: false, error: "Missing Supabase configuration" };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Prepare update data - only include fields that have values
    const updateData: any = {};
    const updatedFields: string[] = [];

    if (brandData.brand_color) {
      updateData.brand_color = brandData.brand_color;
      updatedFields.push('brand_color');
    }

    if (brandData.country) {
      updateData.country = brandData.country;
      updatedFields.push('country');
    }

    if (brandData.banner_url) {
      updateData.banner_url = brandData.banner_url;
      updatedFields.push('banner_url');
    }

    if (brandData.logo_url) {
      updateData.logo_url = brandData.logo_url;
      updatedFields.push('logo_url');
    }

    if (brandData.business_overview) {
      updateData.business_overview = brandData.business_overview;
      updatedFields.push('business_overview');
    }

    if (brandData.employees_count) {
      updateData.employees_count = brandData.employees_count;
      updatedFields.push('employees_count');
    }

    // Only proceed if we have data to update
    if (Object.keys(updateData).length === 0) {
      console.log("No brand data to update");
      return { success: true, updated_fields: [] };
    }

    console.log(`Updating organization with fields: ${updatedFields.join(', ')}`);

    // Update the organization
    const { error } = await supabase
      .from('organizations')
      .update(updateData)
      .eq('id', organizationId);

    if (error) {
      console.error("Error updating organization:", error);
      return { success: false, error: error.message };
    }

    console.log(`Successfully updated organization with ${updatedFields.length} fields`);
    return { success: true, updated_fields: updatedFields };

  } catch (error) {
    console.error(`Error in organization processor: ${error instanceof Error ? error.message : error}`);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to update organization" 
    };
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