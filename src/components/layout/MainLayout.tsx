
import { useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarInset, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";
import { Spinner } from "@/components/ui/spinner";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  const { isProfileLoading, organization } = useAuth();

  if (isProfileLoading) {
    return (
      <div className="flex min-h-screen w-full bg-background items-center justify-center">
        <Spinner size="lg" />
        <span className="ml-2 text-muted-foreground">Loading organization data...</span>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="flex min-h-screen w-full bg-background items-center justify-center flex-col">
        <p className="text-lg font-medium mb-4">Organization Required</p>
        <p className="text-muted-foreground mb-6">Please set up your organization to continue.</p>
        <a href="/organization-setup" className="px-4 py-2 bg-primary text-primary-foreground rounded-md">
          Set Up Organization
        </a>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <SidebarRail />
        <SidebarInset className="p-0 w-full">
          <div className="w-full">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
