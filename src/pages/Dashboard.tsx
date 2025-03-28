
import { useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, LogOut, Settings, Users } from "lucide-react";

const Dashboard = () => {
  const { user, userProfile, organization, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // If user is logged in but doesn't have an organization, redirect to organization setup
    if (user && userProfile && !organization) {
      navigate("/organization-setup");
    }
  }, [user, userProfile, organization, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/organization-settings")}>
            <Settings className="h-4 w-4 mr-2" />
            Organization Settings
          </Button>
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Organization</CardTitle>
            <CardDescription>Manage your organization settings</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{organization?.name || "No Organization"}</p>
          </CardContent>
          <CardFooter>
            <Button variant="outline" asChild>
              <Link to="/organization-settings">
                <Building className="mr-2 h-4 w-4" />
                Settings
              </Link>
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI Agents</CardTitle>
            <CardDescription>Manage your AI agents</CardDescription>
          </CardHeader>
          <CardContent>
            <p>Create and manage AI agents for your organization.</p>
          </CardContent>
          <CardFooter>
            <Button variant="outline" asChild>
              <Link to="/agents">
                <Users className="mr-2 h-4 w-4" />
                View Agents
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
