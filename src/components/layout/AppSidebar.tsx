
import { useAuth } from "@/contexts/AuthContext";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Inbox, LucideHammer, LogOut, Users, Cog, Palette, Compass, Shield, LayoutDashboard } from "lucide-react";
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
];

// Settings navigation items
const settingsItems = [
  { to: "/settings/general", label: "General Setup", icon: Cog },
  { to: "/settings/appearance", label: "Appearance", icon: Palette },
];

// Advanced Settings navigation items
const advancedSettingsItems = [
  { to: "/knowledge", label: "Knowledge", icon: BookOpen },
  { to: "/rules", label: "Rules", icon: LucideHammer },
];

// Super Admin navigation items
const superAdminItems = [
  { to: "/settings/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/settings/admin/templates", label: "Agent Templates", icon: Users },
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
    
    return location.pathname === path;
  };

  const getOrgInitials = (name: string) => {
    if (!name) return "AI";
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

  return (
    <Sidebar>
      <SidebarContent>
        <div className="px-3 py-5 md:py-7 flex flex-col items-center gap-2">
          <Avatar className="h-16 w-16">
            <AvatarImage src={organization?.logo_url || ""} alt={organization?.name || "Organization"} />
            <AvatarFallback className="text-lg font-semibold">
              {getOrgInitials(organization?.name || "AI")}
            </AvatarFallback>
          </Avatar>
          <div className="text-center">
            <Link to="/" className="text-sidebar-foreground">
              <h1 className="text-sm font-medium">{organization?.name || "Organization"}</h1>
            </Link>
          </div>
        </div>
        <ScrollArea className="h-[calc(100vh-200px)]">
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
          )}
        </ScrollArea>
      </SidebarContent>
      
      <SidebarFooter>
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="truncate">
            <div className="text-sm font-medium truncate">
              {organization?.name || "Organization"}
            </div>
            <div className="text-xs text-sidebar-foreground/70 truncate">
              {user?.email || ""}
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
