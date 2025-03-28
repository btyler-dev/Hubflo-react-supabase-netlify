
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Save } from "lucide-react";

type AgentKnowledgeTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentKnowledgeTab = ({ agent, updateAgent }: AgentKnowledgeTabProps) => {
  const [instructions, setInstructions] = useState(agent.instructions || "");
  const [restrictions, setRestrictions] = useState(agent.restrictions || "");
  const [servicesOverview, setServicesOverview] = useState(agent.services_overview || "");
  const [businessOverview, setBusinessOverview] = useState(agent.business_overview || "");
  const [importantInstructions, setImportantInstructions] = useState(agent.important_instructions || "");
  
  const [isSavingInstructions, setIsSavingInstructions] = useState(false);
  const [isSavingRestrictions, setIsSavingRestrictions] = useState(false);
  const [isSavingServicesOverview, setIsSavingServicesOverview] = useState(false);
  const [isSavingBusinessOverview, setIsSavingBusinessOverview] = useState(false);
  const [isSavingImportantInstructions, setIsSavingImportantInstructions] = useState(false);
  
  const handleSaveInstructions = async () => {
    setIsSavingInstructions(true);
    await updateAgent({ instructions });
    setIsSavingInstructions(false);
  };
  
  const handleSaveRestrictions = async () => {
    setIsSavingRestrictions(true);
    await updateAgent({ restrictions });
    setIsSavingRestrictions(false);
  };
  
  const handleSaveServicesOverview = async () => {
    setIsSavingServicesOverview(true);
    await updateAgent({ services_overview: servicesOverview });
    setIsSavingServicesOverview(false);
  };
  
  const handleSaveBusinessOverview = async () => {
    setIsSavingBusinessOverview(true);
    await updateAgent({ business_overview: businessOverview });
    setIsSavingBusinessOverview(false);
  };
  
  const handleSaveImportantInstructions = async () => {
    setIsSavingImportantInstructions(true);
    await updateAgent({ important_instructions: importantInstructions });
    setIsSavingImportantInstructions(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Instructions</CardTitle>
          <CardDescription>
            Provide custom instructions for how your agent should respond to users.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Enter custom instructions for your agent..."
            className="min-h-[150px]"
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSaveInstructions} disabled={isSavingInstructions}>
            {isSavingInstructions && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Instructions
          </Button>
        </CardFooter>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Restrictions</CardTitle>
          <CardDescription>
            Specify topics or responses that your agent should avoid.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={restrictions}
            onChange={(e) => setRestrictions(e.target.value)}
            placeholder="Enter topics or responses your agent should avoid..."
            className="min-h-[150px]"
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSaveRestrictions} disabled={isSavingRestrictions}>
            {isSavingRestrictions && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Restrictions
          </Button>
        </CardFooter>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Services Overview</CardTitle>
          <CardDescription>
            Describe the services your agent can provide to users.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={servicesOverview}
            onChange={(e) => setServicesOverview(e.target.value)}
            placeholder="Describe the services your agent offers..."
            className="min-h-[150px]"
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSaveServicesOverview} disabled={isSavingServicesOverview}>
            {isSavingServicesOverview && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Services Overview
          </Button>
        </CardFooter>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Business Overview</CardTitle>
          <CardDescription>
            Provide information about your business for the agent to use.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={businessOverview}
            onChange={(e) => setBusinessOverview(e.target.value)}
            placeholder="Enter information about your business..."
            className="min-h-[150px]"
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSaveBusinessOverview} disabled={isSavingBusinessOverview}>
            {isSavingBusinessOverview && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Business Overview
          </Button>
        </CardFooter>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Important Instructions</CardTitle>
          <CardDescription>
            Add critical instructions that your agent must follow.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={importantInstructions}
            onChange={(e) => setImportantInstructions(e.target.value)}
            placeholder="Enter critical instructions your agent must follow..."
            className="min-h-[150px]"
          />
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleSaveImportantInstructions} disabled={isSavingImportantInstructions}>
            {isSavingImportantInstructions && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Important Instructions
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default AgentKnowledgeTab;
