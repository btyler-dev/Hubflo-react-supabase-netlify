
import AppearanceSettings from "./AppearanceSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";
import MainLayout from "@/components/layout/MainLayout";

const AppearanceSettingsPage = () => {
  return (
    <MainLayout>
      <SettingsLayout title="Appearance Settings">
        <AppearanceSettings />
      </SettingsLayout>
    </MainLayout>
  );
};

export default AppearanceSettingsPage;
