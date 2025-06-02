import AppearanceSettings from "./AppearanceSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";

const AppearanceSettingsPage = () => {
  return (
    <SettingsLayout 
      title="Appearance Settings"
      description="Customize your organization's visual identity"
    >
      <AppearanceSettings />
    </SettingsLayout>
  );
};

export default AppearanceSettingsPage;
