
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Plus, LogOut, Settings, Database, Bot, Building } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AppSidebar() {
  const { user, userProfile, organization, signOut } = useAuth();
  const location = useLocation();
  
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase();
  };

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4 flex flex-col items-center">
        <Link to="/agents" className="flex flex-col items-center space-y-2">
          {organization?.logo_url ? (
            <Avatar className="h-12 w-12">
              <AvatarImage src={organization.logo_url} alt={organization.name || "Organization"} />
              <AvatarFallback>{organization?.name ? getInitials(organization.name) : "Org"}</AvatarFallback>
            </Avatar>
          ) : (
            <Building className="h-12 w-12" />
          )}
          <span className="font-semibold text-lg text-center">{organization?.name || "Organization"}</span>
        </Link>
      </SidebarHeader>
      
      <SidebarContent>
        {/* Agents Section */}
        <SidebarGroup>
          <SidebarGroupLabel>Agents</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  isActive={location.pathname === "/agents" || location.pathname === "/"}
                  tooltip="Agents"
                >
                  <Link to="/agents">
                    <Bot className="h-4 w-4" />
                    <span>All Agents</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  tooltip="Create New Agent"
                >
                  <Link to="/agents/create">
                    <Plus className="h-4 w-4" />
                    <span>Create New</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        
        {/* Knowledge Section */}
        <SidebarGroup>
          <SidebarGroupLabel>Knowledge</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  tooltip="Knowledge Base"
                >
                  <Link to="/knowledge">
                    <Database className="h-4 w-4" />
                    <span>Knowledge Base</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  isActive={location.pathname === "/organization-settings"}
                  tooltip="Settings"
                >
                  <Link to="/organization-settings">
                    <Settings className="h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback>
                {user?.email ? getInitials(user.email.split('@')[0]) : "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="text-sm font-medium">
                Welcome {userProfile?.full_name || user?.email?.split('@')[0] || "User"}
              </span>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" />
            <span className="sr-only">Sign Out</span>
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
