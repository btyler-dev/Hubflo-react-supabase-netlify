
import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { 
  LucideUsers, 
  Layout, 
  Settings, 
  Book, 
  LucideBook,
  FileText,
  LogOut,
  Home,
  Bot,
  BookOpen,
  BookMarked
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

const navLinks = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: <Home className="h-5 w-5" />,
  },
  {
    label: "AI Agents",
    path: "/agents",
    icon: <Bot className="h-5 w-5" />,
  },
  {
    label: "Knowledge Base",
    path: "/knowledge",
    icon: <BookOpen className="h-5 w-5" />,
  },
  {
    label: "Rules",
    path: "/rules",
    icon: <BookMarked className="h-5 w-5" />,
  },
  {
    label: "Settings",
    path: "/settings/business",
    icon: <Settings className="h-5 w-5" />,
  },
];

const AppSidebar = () => {
  const { user, userProfile, organization, signOut } = useAuth();
  
  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="h-screen flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="p-3 flex justify-between items-center border-b border-sidebar-border">
        <span className="font-semibold flex-1 px-2">
          {organization?.name || "My Organization"}
        </span>
      </div>
      
      <ScrollArea className="flex-1">
        <nav className="p-3 space-y-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `flex items-center rounded-md px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                }`
              }
            >
              {link.icon}
              <span className="ml-3">{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </ScrollArea>
      
      <div className="p-3 mt-auto border-t border-sidebar-border">
        <div className="flex items-center">
          <Avatar className="h-8 w-8">
            <AvatarImage src={userProfile?.avatar_url || undefined} />
            <AvatarFallback>{getInitials(userProfile?.full_name || null)}</AvatarFallback>
          </Avatar>
          <div className="ml-3 flex-1 truncate">
            <p className="text-sm font-medium truncate">{userProfile?.full_name || user?.email?.split('@')[0] || "User"}</p>
            <p className="text-xs text-sidebar-foreground/70 truncate">{user?.email}</p>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={signOut}
                className="ml-2 text-sidebar-foreground/70 hover:text-sidebar-foreground rounded p-1"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">Sign out</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );
};

export default AppSidebar;
