
import React from "react";
import { useNavigate } from "react-router-dom";
import { ScrollArea } from "../ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

const AdminLayout = ({ children, title, description }: AdminLayoutProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = React.useState<boolean | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    async function checkAdminStatus() {
      try {
        const { data, error } = await supabase.rpc('is_super_admin');
        
        if (error) {
          throw error;
        }
        
        setIsAdmin(data);
        
        if (!data) {
          toast({
            title: "Access denied",
            description: "You don't have permission to access this page",
            variant: "destructive",
          });
          navigate("/");
        }
      } catch (error: any) {
        console.error("Error checking admin status:", error);
        toast({
          title: "Error",
          description: "Failed to verify admin privileges",
          variant: "destructive",
        });
        navigate("/");
      } finally {
        setIsLoading(false);
      }
    }
    
    checkAdminStatus();
  }, [navigate, toast]);

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return null; // Will redirect from the useEffect
  }

  return (
    <div className="container mx-auto p-3 md:p-4 lg:p-6 max-w-4xl h-full flex flex-col">
      <div className="mb-8">
        <div className="flex items-center space-x-2 mb-2">
          <Shield className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">{title}</h1>
        </div>
        {description && (
          <p className="text-base text-muted-foreground">{description}</p>
        )}
      </div>
      
      <ScrollArea className="flex-1 overflow-y-auto pb-6">
        {children}
      </ScrollArea>
    </div>
  );
};

export default AdminLayout;
