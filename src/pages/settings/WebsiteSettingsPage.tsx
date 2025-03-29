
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
        <div className="max-w-4xl mx-auto">
          <WebsiteSettings />
        </div>
      </SettingsLayout>
    </MainLayout>
  );
};

export default WebsiteSettingsPage;
