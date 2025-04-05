
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { copyToClipboard } from "@/lib/utils";

type AgentChatBubbleTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentChatBubbleTab = ({ agent, updateAgent }: AgentChatBubbleTabProps) => {
  const [greeting, setGreeting] = useState(agent.greeting || "Hi! How can I assist you?");
  const { toast } = useToast();
  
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
            className="flex-1 bg-white text-foreground"
          />
          <Button onClick={handleUpdateGreeting}>Save</Button>
        </div>
        <p className="text-sm text-muted-foreground">
          This message will appear in the bubble when users first visit your website.
        </p>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="embed-code">Embed Code</Label>
        <Textarea 
          id="embed-code"
          value={generateEmbedCode()}
          readOnly
          className="font-mono text-xs h-32 bg-white text-foreground"
        />
        <Button variant="outline" size="sm" onClick={handleCopyEmbedCode}>
          <Copy className="h-4 w-4 mr-2" />
          Copy Embed Code
        </Button>
      </div>
      
      <div className="bg-muted/50 p-4 rounded-md border border-border">
        <h4 className="text-sm font-medium mb-2">How to integrate the chat bubble</h4>
        <ol className="list-decimal list-inside space-y-2 text-sm text-foreground">
          <li>Copy the embed code above</li>
          <li>Paste it before the closing <code>&lt;/body&gt;</code> tag in your website's HTML</li>
          <li>The chat bubble will appear in the bottom right corner of your website</li>
          <li>Customize the greeting message above to personalize the initial message</li>
          <li>The chat bubble will inherit your brand color automatically</li>
        </ol>
        <p className="text-sm text-muted-foreground mt-2">
          This is ideal for websites where you want to provide instant support or information to your visitors.
        </p>
      </div>
    </div>
  );
};

export default AgentChatBubbleTab;
