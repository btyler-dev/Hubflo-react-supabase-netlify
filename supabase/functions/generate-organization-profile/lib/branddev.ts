// Brand.dev API integration module
// Handles fetching brand data from Brand.dev API

export interface BrandDevResponse {
  success: boolean;
  data?: BrandDevData;
  error?: string;
}

export interface BrandDevData {
  status?: string;
  brand?: {
    domain?: string;
    title?: string;
    description?: string;
    slogan?: string;
    colors?: Array<{
      hex: string;
      name: string;
    }>;
    logos?: Array<{
      url: string;
      mode?: string;
      group?: number;
      colors?: Array<{
        hex: string;
        name: string;
      }>;
      resolution?: {
        width: number;
        height: number;
        aspect_ratio: number;
      };
      type?: string;
    }>;
    backdrops?: Array<{
      url: string;
      colors?: Array<{
        hex: string;
        name: string;
      }>;
      resolution?: {
        width: number;
        height: number;
        aspect_ratio: number;
      };
    }>;
    address?: {
      street?: string;
      city?: string;
      country?: string;
      country_code?: string;
      state_province?: string;
      state_code?: string;
      postal_code?: string;
    };
    socials?: Array<{
      type: string;
      url: string;
    }>;
    stock?: any;
    fonts?: Array<{
      usage: string;
      name: string;
    }>;
    email?: string;
    phone?: string;
  };
  code?: number;
}

export interface ExtractedBrandData {
  brand_color?: string;
  banner_url?: string;
  logo_url?: string;
  business_overview?: string;
  country?: string;
  contact_info?: {
    email?: string;
    phone?: string;
    website?: string;
  };
}

/**
 * Fetch brand data from Brand.dev API
 */
export async function fetchBrandData(websiteUrl: string): Promise<BrandDevResponse> {
  const apiKey = Deno.env.get('BRAND_DEV_API_KEY');
  
  if (!apiKey) {
    return {
      success: false,
      error: 'Brand.dev API key not configured'
    };
  }

  try {
    // Extract domain from URL
    const domain = new URL(websiteUrl).hostname.replace('www.', '');
    
    console.log(`Fetching brand data for domain: ${domain}`);
    
    const response = await fetch(`https://api.brand.dev/v1/brand/retrieve?domain=${domain}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Brand.dev API error (${response.status}):`, errorText);
      return {
        success: false,
        error: `Brand.dev API error: ${response.status} - ${errorText}`
      };
    }

    const data: BrandDevData = await response.json();
    console.log('Brand.dev API response:', JSON.stringify(data, null, 2));

    if (data.status !== 'ok') {
      return {
        success: false,
        error: `Brand.dev API returned status: ${data.status}`
      };
    }

    return {
      success: true,
      data: data
    };

  } catch (error) {
    console.error('Error calling Brand.dev API:', error);
    return {
      success: false,
      error: `Failed to fetch brand data: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Extract organization-relevant data from Brand.dev response
 */
export function extractOrganizationData(brandData: BrandDevData): ExtractedBrandData {
  console.log('Extracting organization data from Brand.dev response');
  
  const result: ExtractedBrandData = {
    contact_info: {}
  };

  if (!brandData.brand) {
    console.log('No brand data found in response');
    return result;
  }

  const brand = brandData.brand;

  // Extract brand color (first color from the array)
  if (brand.colors && brand.colors.length > 0) {
    result.brand_color = brand.colors[0].hex;
    console.log(`Extracted brand color: ${result.brand_color}`);
  }

  // Extract logo URL (first logo)
  if (brand.logos && brand.logos.length > 0) {
    result.logo_url = brand.logos[0].url;
    console.log(`Extracted logo URL: ${result.logo_url}`);
  }

  // Extract banner/backdrop URL (first backdrop)
  if (brand.backdrops && brand.backdrops.length > 0) {
    result.banner_url = brand.backdrops[0].url;
    console.log(`Extracted banner URL: ${result.banner_url}`);
  }

  // Extract business description
  if (brand.description) {
    result.business_overview = brand.description;
    console.log(`Extracted business overview: ${result.business_overview.substring(0, 100)}...`);
  }

  // Extract country
  if (brand.address?.country) {
    result.country = brand.address.country;
    console.log(`Extracted country: ${result.country}`);
  }

  // Extract contact information
  if (brand.email) {
    result.contact_info!.email = brand.email;
    console.log(`Extracted email: ${result.contact_info.email}`);
  }

  if (brand.phone) {
    result.contact_info!.phone = brand.phone;
    console.log(`Extracted phone: ${result.contact_info.phone}`);
  }

  // Add website URL to contact info
  if (brand.domain) {
    result.contact_info!.website = `https://${brand.domain}`;
    console.log(`Extracted website: ${result.contact_info.website}`);
  }

  console.log('Extraction complete:', result);
  return result;
}

 