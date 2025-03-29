
import WebsiteSettings from "./WebsiteSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";
import MainLayout from "@/components/layout/MainLayout";

const WebsiteSettingsPage = () => {
  return (
    <MainLayout>
      <SettingsLayout 
        title="Website Settings"
        description="Manage your organization's website information"
      >
        <WebsiteSettings />
      </SettingsLayout>
    </MainLayout>
  );
};

export default WebsiteSettingsPage;
