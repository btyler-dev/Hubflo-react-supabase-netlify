
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

type AgentActivationCardProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentActivationCard = ({ agent, updateAgent }: AgentActivationCardProps) => {
  const [isActive, setIsActive] = useState(agent.is_active || false);
  const [isToggling, setIsToggling] = useState(false);
  
  const handleToggleActive = async () => {
    setIsToggling(true);
    const success = await updateAgent({ is_active: !isActive });
    if (success) {
      setIsActive(!isActive);
    }
    setIsToggling(false);
  };

  return (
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
              {isToggling ? (
                <Spinner size="sm" className="mr-2" />
              ) : null}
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
  );
};

export default AgentActivationCard;
