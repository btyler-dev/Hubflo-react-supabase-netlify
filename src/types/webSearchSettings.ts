/**
 * Interface representing web search settings for agents
 */
export interface WebSearchSettings {
  /**
   * Whether Google search is enabled
   */
  google_search: boolean;
  
  /**
   * Whether searching on the company website is enabled
   */
  company_website: boolean;
  
  /**
   * Array of website URLs the agent can search on
   */
  selected_links: string[];
}

/**
 * Generate instruction text based on web search settings
 */
export function generateWebSearchInstructions(
  settings: WebSearchSettings, 
  organizationWebsite?: string | null
): string {
  const instructions: string[] = [];
  
  // Base instruction if any search is enabled
  if (settings.google_search || settings.company_website || settings.selected_links.length > 0) {
    instructions.push("You can browse the internet to reply to the user query.");
  } else {
    return ""; // No web search capabilities enabled
  }
  
  // Google search
  if (settings.google_search) {
    instructions.push("You can browse the entire web.");
  } else if (settings.selected_links.length > 0 || settings.company_website) {
    instructions.push("You can only browse the websites provided below on the web.");
  }
  
  // Company website
  if (settings.company_website && organizationWebsite) {
    instructions.push(`You can try to find an answer on our company website: ${organizationWebsite}`);
  }
  
  // Additional links
  if (settings.selected_links.length > 0) {
    instructions.push("You can try to browse these websites if relevant to answer the user's query:");
    instructions.push(settings.selected_links.join("\n"));
  }
  
  return instructions.join("\n\n");
}

/**
 * Convert the legacy string format to the new WebSearchSettings format
 */
export function convertLegacyWebSearchSetting(legacySetting: string): WebSearchSettings {
  return {
    google_search: legacySetting === "enabled",
    company_website: false,
    selected_links: []
  };
}

/**
 * Check if any web search capability is enabled
 */
export function isWebSearchEnabled(settings: WebSearchSettings | string | null | undefined): boolean {
  if (!settings) return false;
  
  // Handle legacy string format
  if (typeof settings === "string") {
    return settings === "enabled";
  }
  
  // Handle new object format
  return settings.google_search || 
         settings.company_website || 
         (settings.selected_links && settings.selected_links.length > 0);
} 