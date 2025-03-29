
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Copy, ExternalLink, MessageSquare, Link } from "lucide-react";
import { copyToClipboard } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useState } from "react";

type AgentPublishDropdownProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentPublishDropdown = ({ agent, updateAgent }: AgentPublishDropdownProps) => {
  const [greeting, setGreeting] = useState(agent.greeting || "Hi! How can I assist you?");
  const shareableLink = `${window.location.origin}/chat/${agent.public_id}`;
  
  const handleCopyLink = () => {
    copyToClipboard(shareableLink, "The shareable link has been copied to your clipboard.");
  };

  const handleUpdateGreeting = async () => {
    await updateAgent({ greeting });
  };

  const generateEmbedCode = () => {
    const origin = window.location.origin;
    const scriptCode = `<script>
  (function() {
    var script = document.createElement('script');
    script.type = 'text/javascript';
    script.async = true;
    script.src = '${origin}/embed.js';
    script.dataset.agentId = '${agent.public_id}';
    script.dataset.type = 'bubble';
    script.dataset.greeting = '${greeting.replace(/'/g, "\\'")}';
    var firstScript = document.getElementsByTagName('script')[0];
    firstScript.parentNode.insertBefore(script, firstScript);
  })();
</script>`;

    return scriptCode;
  };

  const handleCopyEmbedCode = () => {
    copyToClipboard(generateEmbedCode(), "The embed code has been copied to your clipboard.");
  };

  // Only enable the dropdown if agent is active
  const isEnabled = agent.is_active;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button disabled={!isEnabled}>
          Publish
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Share Your Agent</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {/* Share Link Section */}
        <div className="p-2">
          <label className="text-sm font-medium mb-1.5 block">Shareable Link</label>
          <div className="flex items-center gap-1 mb-2">
            <Input value={shareableLink} readOnly className="h-8 text-xs" />
            <Button variant="outline" size="sm" onClick={handleCopyLink} className="shrink-0">
              <Copy className="h-3.5 w-3.5" />
            </Button>
            <Button variant="outline" size="sm" asChild className="shrink-0">
              <a href={shareableLink} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </div>
        
        <DropdownMenuSeparator />
        
        {/* Chat Bubble Section */}
        <div className="p-2">
          <label className="text-sm font-medium mb-1.5 block flex items-center">
            <MessageSquare className="h-3.5 w-3.5 mr-1" />
            Chat Bubble
          </label>
          <div className="space-y-2">
            <div className="flex gap-1">
              <Input 
                value={greeting} 
                onChange={(e) => setGreeting(e.target.value)}
                placeholder="Hi! How can I assist you?"
                className="h-8 text-xs flex-1"
              />
              <Button size="sm" onClick={handleUpdateGreeting} className="shrink-0 h-8">
                Save
              </Button>
            </div>
            <DropdownMenuItem onClick={handleCopyEmbedCode} className="cursor-pointer">
              <Link className="h-3.5 w-3.5 mr-1.5" />
              <span>Copy Embed Code</span>
            </DropdownMenuItem>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default AgentPublishDropdown;
