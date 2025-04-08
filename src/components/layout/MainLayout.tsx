
import { useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarInset, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen h-full w-full bg-gradient-to-b from-[#ECB22D] from-0% via-[#F5DFAA] via-10% to-white to-20%">
        <AppSidebar />
        <SidebarRail />
        <SidebarInset className="p-0 w-full bg-transparent flex-1 overflow-auto">
          <div className="w-full h-full flex flex-col min-h-screen">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
