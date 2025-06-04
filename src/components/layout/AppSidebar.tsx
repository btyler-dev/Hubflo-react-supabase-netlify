import { useAuth } from "@/contexts/AuthContext";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  CreditCard,
  Inbox,
  LogOut,
  Users,
  Cog,
  Palette,
  Compass,
  Shield,
  LayoutDashboard,
  UserCog,
  Database,
  Server,
  Home,
  ChevronDown,
  ChevronRight,
  SearchIcon,
  Bot,
  User,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarMenuItem,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar";
import { useState } from "react";

// Main navigation items
const navItems = [
  { to: "/", label: "Home", icon: Home },
  { to: "/agents", label: "Agents", icon: Bot },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/contacts", label: "Contacts", icon: Users },
  { to: "/knowledge", label: "Knowledge", icon: BookOpen },
];

// Settings navigation items
const settingsItems = [
  { to: "/settings/account", label: "Account", icon: User },
  { to: "/settings/general", label: "General", icon: Cog },
  { to: "/settings/appearance", label: "Appearance", icon: Palette },
  { to: "/pricing", label: "Subscription", icon: CreditCard },
];

// Super Admin navigation items
const superAdminItems = [
  { to: "/super-admin", label: "Overview", icon: Shield },
  { to: "/super-admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/super-admin/templates", label: "Template Manager", icon: Users },
];

// Super Admin secondary items
const superAdminSecondaryItems = [
  { to: "/super-admin/users", label: "User Management", icon: UserCog },
  { to: "/super-admin/organizations", label: "Organizations", icon: Database },
  {
    to: "/super-admin/vector-store-debug",
    label: "Vector Store Debug",
    icon: SearchIcon,
  },
  { to: "/super-admin/system", label: "System Settings", icon: Server },
];

const AppSidebar = () => {
  const { user, organization, signOut, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isActive = (path: string) => {
    // For agents section
    if (path === "/agents" && location.pathname.startsWith("/agents/")) {
      return true;
    }

    // For settings section - exact match only
    if (path.startsWith("/settings/")) {
      return location.pathname === path;
    }

    // For super-admin main page and nested pages
    if (
      path === "/super-admin" &&
      location.pathname.startsWith("/super-admin/")
    ) {
      // Return true only for the exact path to avoid highlighting the main item when on a subpage
      return location.pathname === "/super-admin";
    }

    return location.pathname === path;
  };

  // Check if we're in the super-admin section
  const isSuperAdminSection = location.pathname.startsWith("/super-admin");

  // Check if we're in the settings section to keep settings menu open
  const isSettingsSection = location.pathname.startsWith("/settings/") || location.pathname === "/pricing";

  const getOrgInitials = (name: string) => {
    if (!name) return "FA";
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  const handleAvatarClick = () => {
    navigate("/settings/account");
  };

  const renderRegularNavigation = () => (
    <>
      <SidebarGroup>
        <SidebarMenu className="space-y-3">
          {navItems.map((item) => (
            <SidebarMenuItem key={item.to}>

              <SidebarMenuButton
                asChild
                isActive={isActive(item.to)}
                className="h-16 w-full"
              >
                <Link
                  to={item.to}
                  className="flex flex-col items-center justify-center w-full h-full py-2"
                >
                  <item.icon style={{ width: "1.2rem", height: "1.2rem" }} />
                  <span className="text-[10px] mt-0.5 text-center leading-tight">
                    {item.label}
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}

          {/* Settings as a collapsible item */}
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => setSettingsOpen(!settingsOpen)}
              className="flex flex-col items-center justify-center w-full h-16 py-2"
            >
              <Cog style={{ width: "1.2rem", height: "1.2rem" }} />
              <span className="text-[10px] mt-0.5 text-center leading-tight">
                Settings
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>

          {(settingsOpen || isSettingsSection) && (
            <SidebarMenuSub className="mx-0 px-0 space-y-2 mt-3 border-l-0">
              {settingsItems.map((item) => (
                <SidebarMenuSubItem key={item.to}>

                  <SidebarMenuSubButton
                    asChild
                    isActive={isActive(item.to)}
                    className="h-16 w-full"
                  >

                    <Link
                      to={item.to}
                      className="flex flex-col items-center justify-center w-full h-full py-2"
                    >
                      <item.icon
                        style={{ width: "1.2rem", height: "1.2rem" }}
                      />
                      <span className="text-[9px] mt-0.5 text-center leading-tight">
                        {item.label}
                      </span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
            </SidebarMenuSub>
          )}
        </SidebarMenu>
      </SidebarGroup>

      {isAdmin && (
        <SidebarGroup className="mt-6">
          <SidebarMenu>
            <SidebarMenuItem key="/super-admin">
              <SidebarMenuButton
                asChild
                isActive={false}
                className="h-16 w-full"
              >
                <Link
                  to="/super-admin"
                  className="flex flex-col items-center justify-center w-full h-full py-2"
                >
                  <Shield style={{ width: "1.2rem", height: "1.2rem" }} />
                  <span className="text-[10px] mt-0.5 text-center leading-tight">
                    Super Admin
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      )}
    </>
  );

  const renderSuperAdminNavigation = () => (
    <>
      <SidebarGroup>
        <SidebarMenu className="space-y-3">
          {superAdminItems.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton
                asChild
                isActive={isActive(item.to)}
                className="h-16 w-full"
              >
                <Link
                  to={item.to}
                  className="flex flex-col items-center justify-center w-full h-full py-2"
                >
                  <item.icon style={{ width: "1.2rem", height: "1.2rem" }} />
                  <span className="text-[10px] mt-0.5 text-center leading-tight">
                    {item.label}
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>

      <SidebarGroup className="mt-6">
        <SidebarMenu className="space-y-3">
          {superAdminSecondaryItems.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton
                asChild
                isActive={isActive(item.to)}
                className="h-16 w-full"
              >
                <Link
                  to={item.to}
                  className="flex flex-col items-center justify-center w-full h-full py-2"
                >
                  <item.icon style={{ width: "1.2rem", height: "1.2rem" }} />
                  <span className="text-[10px] mt-0.5 text-center leading-tight">
                    {item.label}
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>

      <SidebarGroup className="mt-6">
        <SidebarMenu>
          <SidebarMenuItem key="back-to-app">
            <SidebarMenuButton asChild isActive={false} className="h-16 w-full">
              <Link
                to="/"
                className="flex flex-col items-center justify-center w-full h-full py-2"
              >
                <Compass style={{ width: "1.2rem", height: "1.2rem" }} />
                <span className="text-[10px] mt-0.5 text-center leading-tight">
                  Back to App
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </>
  );

  return (
    <div className="sidebar-tooltips">
      <Sidebar className="w-[95px] min-w-[95px] max-w-[95px]">
        <SidebarContent>
          <div className="px-2 py-4 flex justify-center">
            <img
              src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/logo%20horizontal%20white%20agents.svg"
              alt="FirmAgent Logo"
              className="h-8 w-auto max-w-[80px] object-contain"
            />
          </div>
          <ScrollArea className="h-[calc(100vh-200px)]">
            {isSuperAdminSection
              ? renderSuperAdminNavigation()
              : renderRegularNavigation()}
          </ScrollArea>
        </SidebarContent>

        <SidebarFooter>
          <div className="px-2 py-3 flex flex-col items-center justify-center space-y-3">
            <div className="flex flex-col items-center">
              <button
                onClick={handleAvatarClick}
                className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center text-white text-sm font-medium cursor-pointer hover:bg-gray-600 transition-colors"
                title="Go to Account Settings"
              >
                {getOrgInitials(organization?.name || "")}
              </button>
              <span className="text-[9px] mt-1 text-center leading-tight text-gray-400 max-w-[80px]">
                {organization?.name || ""}
              </span>
            </div>
            <div className="flex flex-col items-center">
              <button
                onClick={handleSignOut}
                className="text-sidebar-foreground/70 hover:text-sidebar-foreground p-2"
                title="Sign Out"
              >
                <LogOut style={{ width: "1.2rem", height: "1.2rem" }} />
              </button>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
    </div>
  );
};

export default AppSidebar;
