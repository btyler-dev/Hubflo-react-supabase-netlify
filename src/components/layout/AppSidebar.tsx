
import { useAuth } from "@/contexts/AuthContext";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, Bookmark, Coffee, Home, Inbox, LucideHammer, Settings, UserPlus, Users } from "lucide-react";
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

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: Home },
  { to: "/agents", label: "Agents", icon: Users },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/knowledge", label: "Knowledge", icon: BookOpen },
  { to: "/rules", label: "Rules", icon: LucideHammer },
  { to: "/instructions", label: "AI Instructions", icon: BookOpen } // Added new item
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

  const getOrgInitials = (name: string) => {
    if (!name) return "AI";
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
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
