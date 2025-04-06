
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, Check, Edit } from "lucide-react";
import { Input } from "@/components/ui/input";

type AgentDetailHeaderProps = {
  agent: any;
  error?: string | null;
  updateAgent?: (data: Partial<any>) => Promise<boolean>;
};

const AgentDetailHeader = ({ agent, error, updateAgent }: AgentDetailHeaderProps) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [title, setTitle] = useState(agent?.title || "");
  const navigate = useNavigate();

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

  const handleTitleEdit = () => {
    setIsEditingTitle(true);
  };

  const handleTitleSave = async () => {
    if (updateAgent && title.trim() !== agent.title) {
      await updateAgent({ title: title.trim() });
    }
    setIsEditingTitle(false);
  };

  return (
    <div className="mb-6">
      <div className="flex items-center mb-2">
        <Button 
          variant="ghost" 
          size="sm" 
          className="p-0 mr-2" 
          onClick={() => navigate('/agents')}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        
        {isEditingTitle ? (
          <div className="flex items-center">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-xl font-bold h-auto py-1 mr-2"
              autoFocus
              onBlur={handleTitleSave}
              onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
            />
            <Button size="sm" onClick={handleTitleSave}>
              <Check className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <h1 
            className="font-bold tracking-tight flex items-center group cursor-pointer"
            onClick={handleTitleEdit}
          >
            {agent.title}
            <Edit className="h-4 w-4 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
          </h1>
        )}
      </div>
    </div>
  );
};

export default AgentDetailHeader;
