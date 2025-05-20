import { WebSearchSettings, AgentLink } from "../types/webSearchSettings";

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
  if (settings.company_website) {
    if (organizationWebsite) {
      instructions.push(`You can try to find an answer on our company website: ${organizationWebsite}`);
    } else {
      instructions.push("The company website URL is not configured, so skip company-site browsing.");
    }
  }
  
  // Additional links - check for both new links array and legacy selected_links array
  if (settings.links && settings.links.length > 0) {
    instructions.push("You can try to browse these websites if relevant to answer the user's query:");
    
    // Include detailed information for each link, including title and AI instructions if available
    settings.links.forEach((link, index) => {
      const linkDescription = [
        `${index + 1}. ${link.title || 'Website'}: ${link.url}`
      ];
      
      if (link.description) {
        linkDescription.push(`   Description: ${link.description}`);
      }
      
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