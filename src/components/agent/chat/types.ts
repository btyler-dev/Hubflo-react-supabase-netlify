
export type ChatMessage = {
  type: 'user' | 'agent';
  content: string;
};

export type AgentPreviewProps = {
  agent: any;
  organization?: any;
  isPublic?: boolean;
  onError?: (message: string) => void;
  brandColor?: string;
  hideHeader?: boolean;
};
