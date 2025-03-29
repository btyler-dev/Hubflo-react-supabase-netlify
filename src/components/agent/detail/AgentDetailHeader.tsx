
import { Button } from "@/components/ui/button";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Link } from "react-router-dom";

type AgentDetailHeaderProps = {
  agent: any;
  isFullWidth: boolean;
  toggleWidth: () => void;
  error?: string | null;
};

const AgentDetailHeader = ({ agent, isFullWidth, toggleWidth, error }: AgentDetailHeaderProps) => {
  if (error) {
    return (
      <div className="text-center p-8">
        <h2 className="text-2xl font-bold mb-4">Error</h2>
        <p className="text-muted-foreground mb-6">{error || "Agent not found"}</p>
        <Button asChild>
          <Link to="/agents">Back to Agents</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{agent.title}</h1>
        <p className="text-muted-foreground mt-2">{agent.description}</p>
      </div>
      <Button variant="outline" size="icon" onClick={toggleWidth} className="ml-4">
        {isFullWidth ? <PanelLeftOpen /> : <PanelLeftClose />}
      </Button>
    </div>
  );
};

export default AgentDetailHeader;
