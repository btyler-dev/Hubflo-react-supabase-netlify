import React, { useState } from "react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, User, Building2, CreditCard, Settings, Palette } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent } from "@/components/ui/sheet";

// Import existing settings components
import AccountSettingsPage from "./AccountSettingsPage";
import BusinessSettingsPage from "./BusinessSettingsPage";
import AppearanceSettingsPage from "./AppearanceSettingsPage";
import GeneralSettingsContent from "@/components/settings/GeneralSettingsContent";
import SubscriptionSettingsContent from "@/components/settings/SubscriptionSettingsContent";

const settingsPages = [
  { id: "account", label: "Account", icon: User, path: "/settings/account" },
  { id: "business", label: "Business", icon: Building2, path: "/settings/business" },
  { id: "general", label: "General", icon: Settings, path: "/settings/general" },
  { id: "appearance", label: "Appearance", icon: Palette, path: "/settings/appearance" },
  { id: "billing", label: "Billing", icon: CreditCard, path: "/settings/billing" },
];

export default function SettingsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [isSettingsSidebarOpen, setIsSettingsSidebarOpen] = useState(false);

  const currentPath = location.pathname;
  const currentPage = settingsPages.find(page => page.path === currentPath) || settingsPages[0];

  const handlePageSelect = (path: string) => {
    navigate(path);
    setIsSettingsSidebarOpen(false);
  };

  const renderSettingsSidebar = () => (
    <div className="h-full bg-white border-r border-gray-200 overflow-y-auto">
      <div className="p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Settings</h2>
        <nav className="space-y-1">
          {settingsPages.map((page) => {
            const Icon = page.icon;
            const isActive = currentPath === page.path;
            
            return (
              <button
                key={page.id}
                onClick={() => handlePageSelect(page.path)}
                className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-700 border-r-2 border-blue-700"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                <Icon className="mr-3 h-5 w-5" />
                {page.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Desktop Sidebar */}
      {!isMobile && (
        <div className="w-64 flex-shrink-0">
          {renderSettingsSidebar()}
        </div>
      )}

      {/* Mobile Settings Sidebar Sheet */}
      {isMobile && (
        <Sheet open={isSettingsSidebarOpen} onOpenChange={setIsSettingsSidebarOpen}>
          <SheetContent side="left" className="w-64 p-0">
            {renderSettingsSidebar()}
          </SheetContent>
        </Sheet>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navigation */}
        <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile burger menu - opens global sidebar */}
            {isMobile && (
              <SidebarTrigger className="p-2" />
            )}
            
            {/* Mobile dropdown for settings navigation */}
            {isMobile ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 text-left font-medium">
                    <currentPage.icon className="h-5 w-5" />
                    {currentPage.label}
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  {settingsPages.map((page) => {
                    const Icon = page.icon;
                    return (
                      <button
                        key={page.id}
                        onClick={() => handlePageSelect(page.path)}
                        className="w-full flex items-center px-3 py-2 text-sm hover:bg-gray-50 rounded-sm"
                      >
                        <Icon className="mr-3 h-4 w-4" />
                        {page.label}
                      </button>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <h1 className="text-lg font-semibold text-gray-900">Settings</h1>
            )}
          </div>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-auto">
          <Routes>
            <Route path="/account" element={<AccountSettingsPage />} />
            <Route path="/business" element={<BusinessSettingsPage />} />
            <Route path="/appearance" element={<AppearanceSettingsPage />} />
            <Route path="/general" element={
              <div className="p-4">
                <GeneralSettingsContent />
              </div>
            } />
            <Route path="/billing" element={
              <div className="p-4">
                <SubscriptionSettingsContent />
              </div>
            } />
            <Route path="/" element={<AccountSettingsPage />} />
          </Routes>
        </div>
      </div>
    </div>
  );
} 