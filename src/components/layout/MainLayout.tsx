import { useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarInset, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen h-full w-full bg-white">
        <AppSidebar />
        <SidebarRail />
        <SidebarInset className="p-0 w-full flex-1 overflow-x-hidden">
          <div className="w-full h-full flex flex-col min-h-screen max-w-full overflow-x-hidden">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
