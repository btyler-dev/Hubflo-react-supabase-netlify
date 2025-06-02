import { Card, CardContent } from "@/components/ui/card";
import { Info, FormInput, Palette } from "lucide-react";
import AgentFormFieldsTab from "./AgentFormFieldsTab";
import SplashPageCustomizationForm from "./settings/SplashPageCustomizationForm";
import SectionHeader from "../shared/SectionHeader";

interface AgentSplashPageTabProps {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
}

const AgentSplashPageTab = ({ agent, updateAgent }: AgentSplashPageTabProps) => {
  return (
    <div className="w-full space-y-6">
      {/* Pre-Chat Fields Section */}
      <Card className="border rounded-2xl">
        <CardContent className="p-5">
          <SectionHeader 
            icon={<FormInput className="h-5 w-5" />} 
            title="Fields to Collect Pre Chat" 
          />
          
          <AgentFormFieldsTab agent={agent} fieldSection="pre-session" />
        </CardContent>
      </Card>

      {/* Splash Page Customization Section */}
      <Card className="border rounded-2xl">
        <CardContent className="p-5">
          <SectionHeader 
            icon={<Palette className="h-5 w-5" />} 
            title="Splash Page Customization" 
          />
          
          <SplashPageCustomizationForm 
            agent={agent}
            updateAgent={updateAgent}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentSplashPageTab; 