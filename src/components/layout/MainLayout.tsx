import { useAuth } from "@/contexts/AuthContext";
import {
  SidebarProvider,
  SidebarInset,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
      <div
        className="flex h-screen w-full bg-white overflow-hidden"
        style={
          {
            "--sidebar-width": "95px",
            "--sidebar-width-icon": "95px",
            "--sidebar-width-mobile": "48px",
            "--sidebar-width-icon-mobile": "48px",
          } as React.CSSProperties
        }
      >
        <AppSidebar />
        <SidebarRail />
        <SidebarInset className="p-0 w-full flex-1 flex flex-col overflow-hidden">
          {children}
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
