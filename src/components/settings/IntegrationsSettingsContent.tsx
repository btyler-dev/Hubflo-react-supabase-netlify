import SettingsContentWrapper from "./SettingsContentWrapper";
import ZapierIntegrationCard from "@/components/integrations/ZapierIntegrationCard";

const IntegrationsSettingsContent = () => {
  return (
    <SettingsContentWrapper 
      title="Integrations" 
      description="Connect your organization with external tools and services"
    >
      <div className="space-y-6">
        <ZapierIntegrationCard />
      </div>
    </SettingsContentWrapper>
  );
};

export default IntegrationsSettingsContent; 