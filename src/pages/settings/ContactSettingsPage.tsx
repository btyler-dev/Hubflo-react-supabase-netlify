
import ContactSettings from "./ContactSettings";
import SettingsLayout from "@/components/settings/SettingsLayout";

const ContactSettingsPage = () => {
  return (
    <SettingsLayout
      title="Contact Information"
      description="Manage your organization's contact details"
    >
      <ContactSettings />
    </SettingsLayout>
  );
};

export default ContactSettingsPage;
