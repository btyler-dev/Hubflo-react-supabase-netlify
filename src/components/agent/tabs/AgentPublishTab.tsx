
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { BarChart, Copy, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type AgentPublishTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentPublishTab = ({ agent, updateAgent }: AgentPublishTabProps) => {
  const [isActive, setIsActive] = useState(agent.is_active || false);
  const [isToggling, setIsToggling] = useState(false);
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
    // In a real implementation, this would use the actual public URL
    const shareableLink = `https://ai-agent.example.com/${agent.public_id || agent.id}`;
    navigator.clipboard.writeText(shareableLink);
    toast({
      title: "Link copied",
      description: "The shareable link has been copied to your clipboard.",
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
        <Card>
          <CardHeader>
            <CardTitle>Shareable Link</CardTitle>
            <CardDescription>
              Share this link with users to allow them to interact with your agent.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="bg-muted p-2 rounded-md flex-1 text-sm overflow-hidden overflow-ellipsis whitespace-nowrap">
                https://ai-agent.example.com/{agent.public_id || agent.id}
              </div>
              <Button variant="outline" size="sm" onClick={handleCopyLink}>
                <Copy className="h-4 w-4 mr-2" />
                Copy
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href={`https://ai-agent.example.com/${agent.public_id || agent.id}`} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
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
