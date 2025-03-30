
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import ChatBubble from "@/components/agent/ChatBubble";
import { copyToClipboard } from "@/lib/utils";

type AgentChatBubbleTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentChatBubbleTab = ({ agent, updateAgent }: AgentChatBubbleTabProps) => {
  const [greeting, setGreeting] = useState(agent.greeting || "Hi! How can I assist you?");
  const { toast } = useToast();
  const { organization } = useAuth();
  
  const handleUpdateGreeting = async () => {
    const success = await updateAgent({ greeting });
    if (success) {
      toast({
        title: "Greeting updated",
        description: "Your chat bubble greeting has been updated.",
      });
    }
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

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Label htmlFor="greeting">Greeting Message</Label>
        <div className="flex gap-2">
          <Input 
            id="greeting" 
            value={greeting} 
            onChange={(e) => setGreeting(e.target.value)}
            placeholder="Hi! How can I assist you?"
            className="flex-1"
          />
          <Button onClick={handleUpdateGreeting}>Save</Button>
        </div>
        <p className="text-sm text-muted-foreground">
          This message will appear in the bubble when users first visit your website.
        </p>
      </div>
      
      <div className="mt-6">
        <Label className="mb-2 block">Preview</Label>
        <div className="bg-slate-100 rounded-lg p-6 h-80 relative">
          <div className="absolute bottom-0 right-0 scale-75 origin-bottom-right">
            <ChatBubble 
              agentId={agent.public_id}
              greeting={greeting}
              avatarUrl={agent.avatar_url}
              agentName={agent.title}
              organization={organization}
              brandColor={organization?.brand_color || "#060520"}
            />
          </div>
        </div>
      </div>
      
      <div className="space-y-2 mt-6">
        <Label htmlFor="embed-code">Embed Code</Label>
        <Textarea 
          id="embed-code"
          value={generateEmbedCode()}
          readOnly
          className="font-mono text-xs h-32"
        />
        <Button variant="outline" size="sm" onClick={handleCopyEmbedCode}>
          <Copy className="h-4 w-4 mr-2" />
          Copy Embed Code
        </Button>
      </div>
    </div>
  );
};

export default AgentChatBubbleTab;
