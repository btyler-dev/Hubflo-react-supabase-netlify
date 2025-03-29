
import BusinessSettings from "./BusinessSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";
import MainLayout from "@/components/layout/MainLayout";

const BusinessSettingsPage = () => {
  return (
    <MainLayout>
      <SettingsLayout title="Business Settings">
        <BusinessSettings />
      </SettingsLayout>
    </MainLayout>
  );
};

export default BusinessSettingsPage;
