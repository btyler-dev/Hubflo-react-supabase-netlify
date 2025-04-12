export const parseFollowUpSuggestions = (content: string): string[] => {
  const suggestions: string[] = [];
  const regex = /<f>(.*?)<\/f>/g;
  let match;
  
  while ((match = regex.exec(content)) !== null) {
    suggestions.push(match[1]);
  }
  
  return suggestions;
};

export const processMessageContent = (content: string): string => {
  return content.replace(/<f>.*?<\/f>/g, '');
}; 