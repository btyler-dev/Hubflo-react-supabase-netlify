
import { useAuth } from "@/contexts/AuthContext";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, Bookmark, Coffee, Home, Inbox, Settings, UserPlus, Users } from "lucide-react";
import { LucideHammer } from "@/components/ui/globals";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarGroup, 
  SidebarMenuItem, 
  SidebarMenu,
  SidebarMenuButton
} from "@/components/ui/sidebar";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: Home },
  { to: "/agents", label: "Agents", icon: Users },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/knowledge", label: "Knowledge", icon: BookOpen },
  { to: "/rules", label: "Rules", icon: LucideHammer }
];

const settingsItems = [
  { to: "/settings/business", label: "Business", icon: Bookmark },
  { to: "/settings/appearance", label: "Appearance", icon: Coffee },
  { to: "/settings/contact", label: "Contact", icon: UserPlus }
];

const AppSidebar = () => {
  const { user, organization } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === "/agents" && location.pathname.startsWith("/agents/")) {
      return true;
    }
    if (path === "/settings/business" && location.pathname.startsWith("/settings/")) {
      return location.pathname === path;
    }
    return location.pathname === path;
  };

  return (
    <Sidebar>
      <SidebarContent>
        <div className="px-3 py-5 md:py-7 flex items-center justify-center">
          <Link to="/" className="flex items-center gap-2 text-sidebar-foreground">
            <h1 className="text-lg font-bold">Hubflo AI</h1>
          </Link>
        </div>
        <ScrollArea className="h-[calc(100vh-120px)]">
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
        </ScrollArea>
      </SidebarContent>
      <SidebarFooter>
        <div className="px-4 py-3 flex items-center gap-3">
          <Settings className="h-5 w-5 text-sidebar-foreground/70" />
          <div className="truncate">
            <div className="text-sm font-medium truncate">
              {organization?.name || "Organization"}
            </div>
            <div className="text-xs text-sidebar-foreground/70 truncate">
              {user?.email || ""}
            </div>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
