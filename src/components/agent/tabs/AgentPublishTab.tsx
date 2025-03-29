
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { BarChart, Copy, ExternalLink, MessageCircle, Code } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import ChatBubble from "@/components/agent/ChatBubble";

type AgentPublishTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentPublishTab = ({ agent, updateAgent }: AgentPublishTabProps) => {
  const [isActive, setIsActive] = useState(agent.is_active || false);
  const [isToggling, setIsToggling] = useState(false);
  const [chatEmbedType, setChatEmbedType] = useState<"link" | "bubble">("link");
  const [greeting, setGreeting] = useState(agent.greeting || "Hi! How can I assist you?");
  const { toast } = useToast();
  
  const handleToggleActive = async () => {
    setIsToggling(true);
    const success = await updateAgent({ is_active: !isActive });
    if (success) {
      setIsActive(!isActive);
    }
    setIsToggling(false);
  };
  
  const handleCopyLink = () => {
    // Use the actual public URL
    const shareableLink = `${window.location.origin}/chat/${agent.public_id}`;
    navigator.clipboard.writeText(shareableLink);
    toast({
      title: "Link copied",
      description: "The shareable link has been copied to your clipboard.",
    });
  };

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
    script.dataset.type = '${chatEmbedType}';
    script.dataset.greeting = '${greeting.replace(/'/g, "\\'")}';
    var firstScript = document.getElementsByTagName('script')[0];
    firstScript.parentNode.insertBefore(script, firstScript);
  })();
</script>`;

    return scriptCode;
  };

  const handleCopyEmbedCode = () => {
    navigator.clipboard.writeText(generateEmbedCode());
    toast({
      title: "Embed code copied",
      description: "The embed code has been copied to your clipboard.",
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Activation Status</CardTitle>
          <CardDescription>
            Control whether your agent is active and available to users.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <Label htmlFor="agent-active" className="flex flex-col space-y-1">
              <span>Agent Status</span>
              <span className="font-normal text-muted-foreground text-sm">
                {isActive 
                  ? "Your agent is currently active and can be accessed by users." 
                  : "Your agent is currently inactive and cannot be accessed by users."}
              </span>
            </Label>
            <div className="flex items-center space-x-2">
              <Button 
                variant={isActive ? "default" : "outline"} 
                size="sm"
                onClick={handleToggleActive}
                disabled={isToggling}
              >
                {isToggling && (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
                )}
                {isActive ? "Deactivate" : "Activate"}
              </Button>
              <Switch
                id="agent-active"
                checked={isActive}
                onCheckedChange={handleToggleActive}
                disabled={isToggling}
              />
            </div>
          </div>
        </CardContent>
      </Card>
      
      {isActive && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Embed Options</CardTitle>
              <CardDescription>
                Choose how you want to embed your agent on your website.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="bubble" onValueChange={(value) => setChatEmbedType(value as "link" | "bubble")}>
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="link">Share Link</TabsTrigger>
                  <TabsTrigger value="bubble">Chat Bubble</TabsTrigger>
                </TabsList>
                
                <TabsContent value="link" className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <div className="bg-muted p-2 rounded-md flex-1 text-sm overflow-hidden overflow-ellipsis whitespace-nowrap">
                      {`${window.location.origin}/chat/${agent.public_id}`}
                    </div>
                    <Button variant="outline" size="sm" onClick={handleCopyLink}>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a href={`${window.location.origin}/chat/${agent.public_id}`} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Open
                      </a>
                    </Button>
                  </div>
                </TabsContent>
                
                <TabsContent value="bubble" className="space-y-6">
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
                      {/* Chat bubble preview */}
                      <div className="absolute bottom-0 right-0 scale-75 origin-bottom-right">
                        <ChatBubble 
                          agentId={agent.public_id}
                          greeting={greeting}
                          avatarUrl={agent.avatar_url}
                          agentName={agent.title}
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
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </>
      )}
      
      <Card>
        <CardHeader>
          <CardTitle>Usage Statistics</CardTitle>
          <CardDescription>
            Track how users are interacting with your agent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-center">
            <div className="flex flex-col items-center space-y-2 text-muted-foreground">
              <BarChart className="h-12 w-12" />
              <p>Usage statistics will appear here once your agent is active.</p>
              <p className="text-sm">Track conversations, user retention, and more.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentPublishTab;
