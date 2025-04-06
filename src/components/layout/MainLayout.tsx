
import { useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarInset, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen h-screen w-full bg-gradient-to-b from-[#FCFCFC] to-white">
        <AppSidebar />
        <SidebarRail />
        <SidebarInset className="p-0 w-full bg-transparent h-full overflow-hidden">
          <div className="w-full h-full">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
