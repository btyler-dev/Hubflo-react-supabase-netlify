
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Settings, LogOut } from "lucide-react";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  const { signOut } = useAuth();
  const location = useLocation();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <Link to="/agents" className="text-xl font-bold">
            AI Agent Builder
          </Link>
          <nav className="flex items-center space-x-4">
            <Link 
              to="/agents" 
              className={`px-3 py-2 rounded-md transition-colors ${
                location.pathname === "/agents" || location.pathname === "/" || location.pathname.startsWith("/agents/")
                  ? "bg-primary/10 text-primary" 
                  : "hover:bg-muted"
              }`}
            >
              Agents
            </Link>
            
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/organization-settings">
                  <Settings className="h-4 w-4 mr-1" />
                  <span>Settings</span>
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-1" />
                Sign Out
              </Button>
            </div>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
};

export default MainLayout;
