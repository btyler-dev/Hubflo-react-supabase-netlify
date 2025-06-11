import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Settings, Palette, CreditCard, User, Zap } from "lucide-react";
import GeneralSettingsContent from "../../components/settings/GeneralSettingsContent";
import AppearanceSettingsContent from "../../components/settings/AppearanceSettingsContent";
import SubscriptionSettingsContent from "../../components/settings/SubscriptionSettingsContent";
import ProfileSettingsContent from "../../components/settings/ProfileSettingsContent";
import IntegrationsSettingsContent from "../../components/settings/IntegrationsSettingsContent";

type SettingsTab = "general" | "appearance" | "subscription" | "profile" | "integrations";

const SettingsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Get current tab from URL params, default to "general"
  const currentTab = (searchParams.get("tab") as SettingsTab) || "general";
  const [activeTab, setActiveTab] = useState<SettingsTab>(currentTab);

  // Sync activeTab with URL changes
  useEffect(() => {
    setActiveTab(currentTab);
  }, [currentTab]);

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const tabs = [
    {
      id: "general" as const,
      label: "General",
      icon: Settings,
      description: "Organization setup and AI behavior"
    },
    {
      id: "appearance" as const,
      label: "Chat Appearance",
      icon: Palette,
      description: "Branding and visual customization"
    },
    {
      id: "subscription" as const,
      label: "Subscription & Usage",
      icon: CreditCard,
      description: "Billing and plan management"
    },
    {
      id: "integrations" as const,
      label: "Integrations",
      icon: Zap,
      description: "Connect with external tools like Zapier"
    },
    {
      id: "profile" as const,
      label: "My Profile",
      icon: User,
      description: "Account and profile settings"
    }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case "general":
        return <GeneralSettingsContent />;
      case "appearance":
        return <AppearanceSettingsContent />;
      case "subscription":
        return <SubscriptionSettingsContent />;
      case "integrations":
        return <IntegrationsSettingsContent />;
      case "profile":
        return <ProfileSettingsContent />;
      default:
        return <GeneralSettingsContent />;
    }
  };

  return (
    <MainLayout>
      <div className="flex h-full bg-gray-50">
        {/* Left Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 flex-shrink-0">
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage your organization and account preferences
            </p>
          </div>
          
          <ScrollArea className="h-[calc(100vh-140px)]">
            <nav className="p-4 space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 flex items-start gap-3 ${
                      activeTab === tab.id
                        ? "bg-[#8aa3d9] text-white"
                        : "text-gray-700 hover:text-[#8aa3d9] hover:bg-[#8aa3d9] hover:bg-opacity-5"
                    }`}
                  >
                    <Icon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm">{tab.label}</div>
                      <div className={`text-xs mt-0.5 ${
                        activeTab === tab.id 
                          ? "text-white/80" 
                          : "text-gray-500"
                      }`}>
                        {tab.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </ScrollArea>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-8">
              {renderTabContent()}
            </div>
          </ScrollArea>
        </div>
      </div>
    </MainLayout>
  );
};

export default SettingsPage; 