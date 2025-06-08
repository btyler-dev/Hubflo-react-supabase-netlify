/**
 * Utility functions for filtering and cleaning AI message content
 */

/**
 * Removes the "Sources:" footer from AI responses that includes file references
 * Format: "Sources: [1] Referenced content (File: file-xxxxx) [2] Referenced content (File: file-xxxxx)"
 * @param content - The AI message content
 * @returns Cleaned content without the sources footer
 */
export function removeSourcesFooter(content: string): string {
  // Pattern to match "Sources:" followed by file references
  // This handles various formats of source citations with file IDs
  const sourcesPattern = /\n?\s*Sources:\s*\[\d+\][\s\S]*?\(File:\s*file-[^\)]+\)[\s\S]*?$/i;
  
  // Also handle cases where it might start on a new line without "Sources:" prefix
  const fileReferencesPattern = /\n?\s*\[\d+\]\s+.*?\(File:\s*file-[^\)]+\).*$/i;
  
  let cleanedContent = content.replace(sourcesPattern, '');
  cleanedContent = cleanedContent.replace(fileReferencesPattern, '');
  
  // Trim any trailing whitespace
  return cleanedContent.trim();
}

/**
 * Checks if content contains source references that should be filtered
 * @param content - The message content to check
 * @returns True if content contains source references
 */
export function hasSourceReferences(content: string): boolean {
  // Input validation
  if (!content || typeof content !== 'string') {
    return false;
  }
  
  const sourcesPattern = /Sources:\s*\[\d+\]/i;
  const filePattern = /\(File:\s*file-[^\)]+\)/i;
  
  return sourcesPattern.test(content) || filePattern.test(content);
} 