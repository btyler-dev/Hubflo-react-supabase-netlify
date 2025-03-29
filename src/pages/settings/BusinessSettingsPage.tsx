
import BusinessSettings from "./BusinessSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";

const BusinessSettingsPage = () => {
  return (
    <SettingsLayout
      title="Business Settings"
      description="Manage your organization's core business information"
    >
      <BusinessSettings />
    </SettingsLayout>
  );
};

export default BusinessSettingsPage;
