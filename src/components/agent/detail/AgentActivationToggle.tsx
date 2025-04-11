
import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type AgentActivationToggleProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentActivationToggle = ({ agent, updateAgent }: AgentActivationToggleProps) => {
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
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2">
            {isToggling ? (
              <Spinner size="sm" />
            ) : (
              <Switch
                checked={isActive}
                onCheckedChange={handleToggleActive}
                disabled={isToggling}
                className="bg-input data-[state=checked]:bg-[#060520]"
              />
            )}
            <Label htmlFor="agent-active" className="text-sm">
              {isActive ? "Active" : "Inactive"}
            </Label>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>{isActive 
            ? "Your agent is live and accessible to users" 
            : "Your agent is currently not accessible to users"}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default AgentActivationToggle;
