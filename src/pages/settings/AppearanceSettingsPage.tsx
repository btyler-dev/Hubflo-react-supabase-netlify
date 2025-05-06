import AppearanceSettings from "./AppearanceSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";
import MainLayout from "@/components/layout/MainLayout";
import PageHeader from "@/components/layout/PageHeader";

const AppearanceSettingsPage = () => {
  return (
    <MainLayout>
      <PageHeader title="Appearance Settings" />
      <div className="container mx-auto max-w-4xl py-8">
        <p className="text-sm text-muted-foreground mb-6">
          Customize your organization's visual identity
        </p>
        <AppearanceSettings />
      </div>
    </MainLayout>
  );
};

export default AppearanceSettingsPage;
