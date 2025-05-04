import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Copy, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { copyToClipboard } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

type AgentChatBubbleTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentChatBubbleTab = ({ agent, updateAgent }: AgentChatBubbleTabProps) => {
  const [welcomeMessage, setWelcomeMessage] = useState(agent.welcome_message || "Hi! How can I assist you?");
  const [isUpdating, setIsUpdating] = useState(false);
  const [testUrl, setTestUrl] = useState("");
  const { organization } = useAuth();
  const { toast } = useToast();
  
  useEffect(() => {
    // Generate a test link for the chat bubble
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const protocol = window.location.protocol;
    
    setTestUrl(`${protocol}//${hostname}${port}/preview-bubble/${agent.public_id}`);
  }, [agent.public_id]);
  
  const handleUpdateWelcomeMessage = async () => {
    setIsUpdating(true);
    try {
      const success = await updateAgent({ welcome_message: welcomeMessage });
      if (success) {
        toast({
          title: "Welcome message updated",
          description: "Your chat bubble welcome message has been updated.",
        });
      } else {
        throw new Error("Failed to update welcome message");
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "There was a problem updating your welcome message. Please try again.",
      });
    } finally {
      setIsUpdating(false);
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
    script.dataset.welcomeMessage = '${welcomeMessage.replace(/'/g, "\\'")}';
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
        <Label htmlFor="welcomeMessage">Welcome Message</Label>
        <div className="flex gap-2">
          <Input 
            id="welcomeMessage" 
            value={welcomeMessage} 
            onChange={(e) => setWelcomeMessage(e.target.value)}
            placeholder="Hi! How can I assist you?"
            className="flex-1 bg-white text-foreground"
          />
          <Button onClick={handleUpdateWelcomeMessage} disabled={isUpdating}>
            {isUpdating ? "Saving..." : "Save"}
          </Button>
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
      
      <div className="bg-[#f3f5fb] p-4 rounded-md border border-[#e4e7f2]">
        <h4 className="text-sm font-medium mb-2 text-gray-700">How to integrate the chat bubble</h4>
        <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600">
          <li>Copy the embed code above</li>
          <li>Paste it before the closing <code>&lt;/body&gt;</code> tag in your website's HTML</li>
          <li>The chat bubble will appear in the bottom right corner of your website</li>
          <li>Customize the welcome message above to personalize the initial message</li>
          <li>The chat bubble will inherit your brand color automatically</li>
        </ol>
        <p className="text-sm text-gray-600 mt-2">
          This is ideal for websites where you want to provide instant support or information to your visitors.
        </p>
        
        <div className="mt-4 pt-4 border-t border-[#e4e7f2]">
          <h4 className="text-sm font-medium mb-2 text-gray-700">Testing your chat bubble</h4>
          <p className="text-sm text-gray-600 mb-3">
            Want to see how your chat bubble will look? Preview it without adding it to your website:
          </p>
          <Button variant="outline" size="sm" onClick={() => window.open(testUrl, '_blank')}>
            <ExternalLink className="h-4 w-4 mr-2" />
            Preview Chat Bubble
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AgentChatBubbleTab;
