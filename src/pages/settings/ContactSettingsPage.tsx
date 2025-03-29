
import ContactSettings from "./ContactSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";
import MainLayout from "@/components/layout/MainLayout";

const ContactSettingsPage = () => {
  return (
    <MainLayout>
      <SettingsLayout title="Contact Information">
        <ContactSettings />
      </SettingsLayout>
    </MainLayout>
  );
};

export default ContactSettingsPage;
