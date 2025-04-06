
import { Button } from "@/components/ui/button";
import { Copy, ExternalLink } from "lucide-react";
import { copyToClipboard } from "@/lib/utils";
type AgentShareLinkTabProps = {
  agentPublicId: string;
};
const AgentShareLinkTab = ({
  agentPublicId
}: AgentShareLinkTabProps) => {
  const shareableLink = `${window.location.origin}/chat/${agentPublicId}`;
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
