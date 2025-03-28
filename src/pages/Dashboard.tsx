
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut, User, Building, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const { user, signOut, organization } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  // Use the organization's brand color or default to primary color
  const brandColor = organization?.brand_color || undefined;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {organization?.logo_url ? (
              <img 
                src={organization.logo_url} 
                alt={organization.name} 
                className="h-10 w-10 rounded-md object-contain"
              />
            ) : (
              <div 
                className="flex h-10 w-10 items-center justify-center rounded-md"
                style={{ backgroundColor: brandColor || "hsl(var(--primary))" }}
              >
                <Building className="h-6 w-6 text-primary-foreground" />
              </div>
            )}
            <h1 className="text-3xl font-bold tracking-tight">
              {organization?.name || "Dashboard"}
            </h1>
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline" 
              onClick={() => navigate("/organization-settings")}
              className="gap-2"
            >
              <Settings className="h-4 w-4" />
              Organization Settings
            </Button>
            <Button variant="outline" onClick={handleSignOut} className="gap-2">
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Welcome back!</CardTitle>
            <CardDescription>
              You are signed in as {user?.email}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 rounded-lg border p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="h-6 w-6" />
              </div>
              <div>
                <p className="font-medium">Account Information</p>
                <p className="text-sm text-muted-foreground">
                  User ID: {user?.id}
                </p>
                <p className="text-sm text-muted-foreground">
                  Email: {user?.email}
                </p>
              </div>
            </div>
            
            {organization && (
              <div className="mt-4 flex items-center gap-4 rounded-lg border p-4">
                <div 
                  className="flex h-12 w-12 items-center justify-center rounded-full"
                  style={{ 
                    backgroundColor: `${brandColor}20` || "hsl(var(--primary) / 0.1)",
                    color: brandColor || "hsl(var(--primary))" 
                  }}
                >
                  <Building className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-medium">Organization</p>
                  <p className="text-sm text-muted-foreground">
                    {organization.name}
                  </p>
                  {organization.description && (
                    <p className="text-sm text-muted-foreground">
                      {organization.description}
                    </p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Feature Coming Soon</CardTitle>
              <CardDescription>
                This is a placeholder for future features
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your application content will go here. We're building incrementally!
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Feature Coming Soon</CardTitle>
              <CardDescription>
                This is a placeholder for future features
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your application content will go here. We're building incrementally!
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Feature Coming Soon</CardTitle>
              <CardDescription>
                This is a placeholder for future features
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your application content will go here. We're building incrementally!
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
