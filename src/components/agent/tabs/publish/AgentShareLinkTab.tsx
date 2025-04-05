
import { Button } from "@/components/ui/button";
import { Copy, ExternalLink } from "lucide-react";
import { copyToClipboard } from "@/lib/utils";

type AgentShareLinkTabProps = {
  agentPublicId: string;
};

const AgentShareLinkTab = ({ agentPublicId }: AgentShareLinkTabProps) => {
  const shareableLink = `${window.location.origin}/chat/${agentPublicId}`;
  
  const handleCopyLink = () => {
    copyToClipboard(shareableLink, "The shareable link has been copied to your clipboard.");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <div className="bg-[#2f2f2f] p-2 rounded-md flex-1 text-sm overflow-hidden overflow-ellipsis whitespace-nowrap text-foreground">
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
      <div className="bg-muted/50 p-4 rounded-md border border-border">
        <h4 className="text-sm font-medium mb-2 text-foreground">How to use the shareable link</h4>
        <p className="text-sm text-muted-foreground">
          Share this link with your users to give them direct access to your agent. 
          They will need to provide their name and email before chatting with your agent.
          This is ideal for embedding in emails, social media, or sharing directly with specific users.
        </p>
      </div>
    </div>
  );
};

export default AgentShareLinkTab;
