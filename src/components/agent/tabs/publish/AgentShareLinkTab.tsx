import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from '@/components/ui/input';
import { Copy, ExternalLink } from "lucide-react";
import { copyToClipboard } from "@/lib/utils";
import { useToast } from '@/hooks/use-toast';

type AgentShareLinkTabProps = {
  agentUrl: string;
  agentPublicId: string;
};

const AgentShareLinkTab: React.FC<AgentShareLinkTabProps> = ({
  agentUrl,
  agentPublicId
}) => {
  const { toast } = useToast();
  const [shareableLink, setShareableLink] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareableLink(`${window.location.origin}/${encodeURIComponent(agentUrl)}/${agentPublicId}`);
    }
  }, [agentPublicId, agentUrl]);

  const handleCopyLink = () => {
    copyToClipboard(shareableLink, "The shareable link has been copied to your clipboard.");
  };
  return <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <div className="bg-[#F1F1F1] p-2 rounded-md flex-1 text-sm overflow-hidden overflow-ellipsis whitespace-nowrap text-foreground max-w-[400px]">
          {shareableLink}
        </div>
        <Button variant="outline" size="sm" onClick={handleCopyLink}>
          <Copy className="h-4 w-4 mr-2" />
          Copy
        </Button>
        <Button variant="outline" size="sm" asChild>
          <a href={shareableLink} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4 mr-2" />
            Open
          </a>
        </Button>
      </div>
      
    </div>;
};
export default AgentShareLinkTab;
