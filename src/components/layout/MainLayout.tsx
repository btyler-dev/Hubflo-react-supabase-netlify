
import { useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarInset, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen h-screen w-full bg-background dark">
        <AppSidebar />
        <SidebarRail />
        <SidebarInset className="p-0 w-full bg-[#1C1C1C] h-full overflow-hidden">
          <div className="w-full h-full">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
