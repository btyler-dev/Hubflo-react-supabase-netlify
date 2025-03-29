
import AppearanceSettings from "./AppearanceSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";
import MainLayout from "@/components/layout/MainLayout";

const AppearanceSettingsPage = () => {
  return (
    <MainLayout>
      <SettingsLayout 
        title="Appearance Settings"
        description="Customize your organization's visual identity"
      >
        <div className="max-w-4xl mx-auto">
          <AppearanceSettings />
        </div>
      </SettingsLayout>
    </MainLayout>
  );
};

export default AppearanceSettingsPage;
