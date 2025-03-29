
import BusinessSettings from "./BusinessSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";
import MainLayout from "@/components/layout/MainLayout";

const BusinessSettingsPage = () => {
  return (
    <MainLayout>
      <SettingsLayout 
        title="Business Settings"
        description="Manage your organization's core business information"
      >
        <div className="max-w-4xl mx-auto">
          <BusinessSettings />
        </div>
      </SettingsLayout>
    </MainLayout>
  );
};

export default BusinessSettingsPage;
