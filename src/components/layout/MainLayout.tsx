import { useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarInset, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen max-h-screen h-screen w-full bg-white overflow-hidden">
        <AppSidebar />
        <SidebarRail />
        <SidebarInset className="p-0 w-full flex-1 overflow-hidden">
          <div className="w-full h-full flex flex-col max-h-screen overflow-hidden">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
