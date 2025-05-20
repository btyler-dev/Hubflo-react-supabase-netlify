/**
 * Interface representing a link in the agent's web search settings
 */
export interface AgentLink {
  /**
   * Unique ID for the link
   */
  id: string;

  /**
   * Title of the link
   */
  title: string;

  /**
   * URL of the link
   */
  url: string;

  /**
   * General description of what the link is about
   */
  description: string | null;

  /**
   * Specific instructions for how the AI should use this link
   */
  ai_instructions: string | null;

  /**
   * Timestamp of when the link was created
   */
  created_at: string;
}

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
   * @deprecated Use the links array instead
   */
  selected_links?: string[];

  /**
   * Array of link objects the agent can search on
   */
  links: AgentLink[];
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
  if (settings.google_search || settings.company_website || 
      (settings.links && settings.links.length > 0) || 
      (settings.selected_links && settings.selected_links.length > 0)) {
    instructions.push("You can browse the internet to reply to the user query.");
  } else {
    return ""; // No web search capabilities enabled
  }
  
  // Google search
  if (settings.google_search) {
    instructions.push("You can browse the entire web.");
  } else if ((settings.links && settings.links.length > 0) || 
             (settings.selected_links && settings.selected_links.length > 0) || 
             settings.company_website) {
    instructions.push("You can only browse the websites provided below on the web.");
  }
  
  // Company website
  if (settings.company_website && organizationWebsite) {
    instructions.push(`You can try to find an answer on our company website: ${organizationWebsite}`);
  }
  
  // Additional links - check for both new links array and legacy selected_links array
  if (settings.links && settings.links.length > 0) {
    instructions.push("You can try to browse these websites if relevant to answer the user's query:");
    
    // Include detailed information for each link, including title and AI instructions if available
    settings.links.forEach((link, index) => {
      const linkDescription = [
        `${index + 1}. ${link.title || 'Website'}: ${link.url}`
      ];
      
      if (link.ai_instructions) {
        linkDescription.push(`   Instructions: ${link.ai_instructions}`);
      }
      
      instructions.push(linkDescription.join('\n'));
    });
  } else if (settings.selected_links && settings.selected_links.length > 0) {
    // Legacy format - simple list of URLs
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
    links: [],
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
         (settings.links && settings.links.length > 0) ||
         (settings.selected_links && settings.selected_links.length > 0);
} 