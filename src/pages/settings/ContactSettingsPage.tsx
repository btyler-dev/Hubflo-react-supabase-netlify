
import ContactSettings from "./ContactSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";
import MainLayout from "@/components/layout/MainLayout";

const ContactSettingsPage = () => {
  return (
    <MainLayout>
      <SettingsLayout 
        title="Contact Information"
        description="Manage your organization's contact details"
      >
        <ContactSettings />
      </SettingsLayout>
    </MainLayout>
  );
};

export default ContactSettingsPage;
