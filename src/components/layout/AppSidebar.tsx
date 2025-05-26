import { useAuth } from "@/contexts/AuthContext";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Inbox,
  LucideHammer,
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
  CreditCard,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarMenuItem,
  SidebarMenu,
  SidebarMenuButton
} from "@/components/ui/sidebar";

// Main navigation items
const navItems = [
  { to: "/onboarding", label: "Onboarding", icon: Compass },
  { to: "/agents", label: "Agents", icon: Users },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/contacts", label: "Contacts", icon: Users },
];

// Settings navigation items
const settingsItems = [
  { to: "/settings/general", label: "General Setup", icon: Cog },
  { to: "/settings/appearance", label: "Appearance", icon: Palette },
  { to: "/pricing", label: "Pricing & Plans", icon: CreditCard },
  { to: "/settings/account", label: "Account Settings", icon: UserCog },
];

// Advanced Settings navigation items
const advancedSettingsItems = [
  { to: "/knowledge", label: "Knowledge", icon: BookOpen },
  { to: "/rules", label: "Rules", icon: LucideHammer },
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
  { to: "/super-admin/system", label: "System Settings", icon: Server },
];

const AppSidebar = () => {
  const { user, organization, signOut, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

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
    if (path === "/super-admin" && location.pathname.startsWith("/super-admin/")) {
      // Return true only for the exact path to avoid highlighting the main item when on a subpage
      return location.pathname === "/super-admin";
    }

    return location.pathname === path;
  };

  // Check if we're in the super-admin section
  const isSuperAdminSection = location.pathname.startsWith("/super-admin");

  const getOrgInitials = (name: string) => {
    if (!name) return "FA";
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  const renderRegularNavigation = () => (
    <>
      <SidebarGroup>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton asChild isActive={isActive(item.to)}>
                <Link to={item.to} className="flex items-center gap-3 w-full">
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>

      <SidebarGroup className="mt-6">
        <div className="px-4 mb-2 text-xs font-medium text-sidebar-foreground/70">
          Settings
        </div>
        <SidebarMenu>
          {settingsItems.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton asChild isActive={isActive(item.to)}>
                <Link to={item.to} className="flex items-center gap-3 w-full">
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>

      <SidebarGroup className="mt-6">
        <div className="px-4 mb-2 text-xs font-medium text-sidebar-foreground/70">
          Advanced Settings
        </div>
        <SidebarMenu>
          {advancedSettingsItems.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton asChild isActive={isActive(item.to)}>
                <Link to={item.to} className="flex items-center gap-3 w-full">
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>

      {isAdmin && (
        <SidebarGroup className="mt-6">
          <div className="px-4 mb-2 text-xs font-medium text-sidebar-foreground/70 flex items-center gap-1">
            <Shield className="h-3 w-3 text-primary" />
            <span>Super Admin</span>
          </div>
          <SidebarMenu>
            <SidebarMenuItem key="/super-admin">
              <SidebarMenuButton asChild isActive={false}>
                <Link to="/super-admin" className="flex items-center gap-3 w-full">
                  <Shield className="h-5 w-5" />
                  <span>Access Super Admin</span>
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
        <div className="px-4 mb-2 text-xs font-medium text-sidebar-foreground/70 flex items-center gap-1">
          <Shield className="h-3 w-3 text-primary" />
          <span>Super Admin</span>
        </div>
        <SidebarMenu>
          {superAdminItems.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton asChild isActive={isActive(item.to)}>
                <Link to={item.to} className="flex items-center gap-3 w-full">
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>

      <SidebarGroup className="mt-6">
        <div className="px-4 mb-2 text-xs font-medium text-sidebar-foreground/70">
          Administration
        </div>
        <SidebarMenu>
          {superAdminSecondaryItems.map((item) => (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton asChild isActive={isActive(item.to)}>
                <Link to={item.to} className="flex items-center gap-3 w-full">
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>

      <SidebarGroup className="mt-6">
        <SidebarMenu>
          <SidebarMenuItem key="back-to-app">
            <SidebarMenuButton asChild isActive={false}>
              <Link to="/onboarding" className="flex items-center gap-3 w-full">
                <Compass className="h-5 w-5" />
                <span>Back to Main App</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </>
  );

  return (
    <Sidebar>
      <SidebarContent>
        <div className="px-3 py-5 md:py-7 flex flex-col items-center gap-2">
          <Avatar className="h-16 w-16">
            <AvatarImage src="/lovable-uploads/124f7a66-5ec7-453e-a26f-4c6c7b65eee9.png" alt="FirmAgent" />
            <AvatarFallback className="text-lg font-semibold">
              FA
            </AvatarFallback>
          </Avatar>
          <div className="text-center">
            <h1 className="text-[16px] font-medium text-sidebar-foreground">FirmAgent</h1>
            <p className="text-xs text-sidebar-foreground/50">By Hubflo</p>
          </div>
        </div>
        <ScrollArea className="h-[calc(100vh-200px)]">
          {isSuperAdminSection ? renderSuperAdminNavigation() : renderRegularNavigation()}
        </ScrollArea>
      </SidebarContent>

      <SidebarFooter>
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="truncate">
            <div className="text-sm font-medium truncate">
              {user?.email || ""}
            </div>
            <div className="text-xs text-sidebar-foreground/70 truncate">
              {organization?.name || ""}
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="text-sidebar-foreground/70 hover:text-sidebar-foreground"
            title="Sign out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
