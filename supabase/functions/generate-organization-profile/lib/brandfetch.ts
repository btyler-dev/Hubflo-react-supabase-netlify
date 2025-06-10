// Brand Fetch API integration module
// Handles fetching brand data from Brand Fetch API

export interface BrandFetchResponse {
  success: boolean;
  data?: BrandFetchData;
  error?: string;
}

export interface BrandFetchData {
  id?: string;
  name?: string;
  domain?: string;
  description?: string;
  longDescription?: string;
  logos?: BrandFetchLogo[];
  colors?: BrandFetchColor[];
  images?: BrandFetchImage[];
  company?: {
    employees?: number;
    location?: {
      country?: string;
      countryCode?: string;
      city?: string;
      state?: string;
    };
  };
}

export interface BrandFetchLogo {
  theme?: string;
  formats?: Array<{
    src: string;
    format: string;
    height?: number;
    width?: number;
    size?: number;
    background?: string;
  }>;
  tags?: any[];
  type?: string;
}

export interface BrandFetchColor {
  hex: string;
  type: string;
  brightness?: number;
}

export interface BrandFetchImage {
  formats?: Array<{
    src: string;
    format: string;
    height?: number;
    width?: number;
    size?: number;
    background?: string;
  }>;
  tags?: any[];
  type?: string;
}

export interface ExtractedBrandData {
  brand_color?: string;
  country?: string;
  banner_url?: string;
  logo_url?: string;
  business_overview?: string;
  employees_count?: number;
}

/**
 * Fetch brand data from Brand Fetch API
 */
export async function fetchBrandData(websiteUrl: string): Promise<BrandFetchResponse> {
  console.log(`Starting Brand Fetch for URL: ${websiteUrl}`);
  
  try {
    // Get Brand Fetch API key from environment
    const brandFetchApiKey = Deno.env.get("BRANDFETCH_API_KEY");
    if (!brandFetchApiKey) {
      console.error("BRANDFETCH_API_KEY is not configured");
      return { success: false, error: "Brand Fetch API key is not configured" };
    }

    // Clean the URL for Brand Fetch API
    let cleanUrl = websiteUrl;
    if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
      cleanUrl = cleanUrl.replace(/^https?:\/\//, '');
    }
    
    // Remove trailing slash if present
    cleanUrl = cleanUrl.replace(/\/$/, '');
    
    console.log(`Calling Brand Fetch API with domain: ${cleanUrl}`);
    
    // Call Brand Fetch API
    const response = await fetch(`https://api.brandfetch.io/v2/brands/${cleanUrl}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${brandFetchApiKey}`,
        'Content-Type': 'application/json',
      },
    });

    console.log(`Brand Fetch API response status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Brand Fetch API error: ${response.status} - ${errorText}`);
      return { 
        success: false, 
        error: `Brand Fetch API error: ${response.status} - ${errorText}` 
      };
    }

    const data = await response.json();
    console.log(`Brand Fetch API successful, received data for: ${data.name || 'Unknown'}`);
    
    return { success: true, data };

  } catch (error) {
    console.error(`Error calling Brand Fetch API: ${error instanceof Error ? error.message : error}`);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to connect to Brand Fetch API" 
    };
  }
}

/**
 * Extract relevant organization data from Brand Fetch response
 */
export function extractOrganizationData(brandData: BrandFetchData): ExtractedBrandData {
  console.log("Extracting organization data from Brand Fetch response");
  
  const extracted: ExtractedBrandData = {};

  // Extract brand color (prioritize "brand" type, fallback to "accent")
  if (brandData.colors && brandData.colors.length > 0) {
    const brandColor = brandData.colors.find(c => c.type === 'brand') || 
                      brandData.colors.find(c => c.type === 'accent') ||
                      brandData.colors[0];
    
    if (brandColor) {
      extracted.brand_color = brandColor.hex;
      console.log(`Extracted brand color: ${brandColor.hex} (type: ${brandColor.type})`);
    }
  }

  // Extract country
  if (brandData.company?.location?.country) {
    extracted.country = brandData.company.location.country;
    console.log(`Extracted country: ${extracted.country}`);
  }

  // Extract banner image (look for type "banner")
  if (brandData.images && brandData.images.length > 0) {
    const bannerImage = brandData.images.find(img => img.type === 'banner');
    if (bannerImage && bannerImage.formats && bannerImage.formats.length > 0) {
      // Prioritize larger formats, prefer PNG/JPG over SVG for banners
      const bestFormat = bannerImage.formats
        .filter(f => f.format !== 'svg')
        .sort((a, b) => (b.width || 0) - (a.width || 0))[0] || 
        bannerImage.formats[0];
      
      extracted.banner_url = bestFormat.src;
      console.log(`Extracted banner URL: ${extracted.banner_url}`);
    }
  }

  // Extract logo (prioritize light theme, then any theme)
  if (brandData.logos && brandData.logos.length > 0) {
    const logo = brandData.logos.find(l => l.theme === 'light') || 
                 brandData.logos.find(l => !l.theme || l.theme === 'dark') ||
                 brandData.logos[0];
    
    if (logo && logo.formats && logo.formats.length > 0) {
      // Prioritize SVG for logos, then PNG
      const bestFormat = logo.formats.find(f => f.format === 'svg') ||
                        logo.formats.find(f => f.format === 'png') ||
                        logo.formats[0];
      
      extracted.logo_url = bestFormat.src;
      console.log(`Extracted logo URL: ${extracted.logo_url} (format: ${bestFormat.format})`);
    }
  }

  // Extract business overview (combine description and longDescription)
  const descriptions = [brandData.description, brandData.longDescription]
    .filter(Boolean)
    .filter(desc => desc && desc.trim().length > 0);
  
  if (descriptions.length > 0) {
    extracted.business_overview = descriptions.join('\n\n');
    console.log(`Extracted business overview (${extracted.business_overview.length} chars)`);
  }

  // Extract employees count
  if (brandData.company?.employees) {
    extracted.employees_count = brandData.company.employees;
    console.log(`Extracted employees count: ${extracted.employees_count}`);
  }

  return extracted;
} 