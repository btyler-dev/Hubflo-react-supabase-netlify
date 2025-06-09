import { useState, useEffect } from "react";
import { Copy, Check, ExternalLink, Zap } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import SettingsContentWrapper from "./SettingsContentWrapper";

const IntegrationsSettingsContent = () => {
  const [apiKey, setApiKey] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { organization } = useAuth();
  const { toast } = useToast();

  // Use the anon key for the organization - this is safe to display publicly
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMxOTYzODksImV4cCI6MjA1ODc3MjM4OX0.FU12ibgIIk0uG3u3oXDFl43Rn4nuzV1xWEozT7CQcNg";

  useEffect(() => {
    if (organization) {
      setApiKey(SUPABASE_ANON_KEY);
      setIsLoading(false);
    }
  }, [organization]);

  const handleCopyApiKey = async () => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      toast({
        title: "API Key copied!",
        description: "You can now paste this key in Zapier.",
      });
      
      // Reset the copied state after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to copy",
        description: "Please manually copy the API key.",
      });
    }
  };

  const openZapierDocs = () => {
    window.open("https://zapier.com/apps/categories/developer-tools", "_blank");
  };

  if (isLoading) {
    return (
      <SettingsContentWrapper 
        title="Integrations" 
        description="Connect your organization with external tools and services"
      >
        <div className="flex justify-center py-8">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      </SettingsContentWrapper>
    );
  }

  return (
    <SettingsContentWrapper 
      title="Integrations" 
      description="Connect your organization with external tools and services"
    >
      <div className="space-y-6">
        {/* Zapier Integration Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Zap className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <CardTitle className="text-lg">Zapier Integration</CardTitle>
                <CardDescription>
                  Automate workflows when conversations are completed
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* API Key Section */}
            <div className="space-y-3">
              <Label htmlFor="api-key" className="text-sm font-medium">
                API Key for Zapier
              </Label>
              <div className="flex gap-2">
                <Input
                  id="api-key"
                  type="password"
                  value={apiKey}
                  readOnly
                  className="flex-1 font-mono text-sm"
                  placeholder="Loading API key..."
                />
                <Button
                  onClick={handleCopyApiKey}
                  variant="outline"
                  size="sm"
                  className="px-3"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Copy this API key and use it to authenticate your Zapier integration.
              </p>
            </div>

            {/* Setup Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Setup Instructions</h4>
              <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                <li>Copy the API key above</li>
                <li>Go to Zapier and create a new Zap</li>
                <li>Search for "FirmAgent" in the trigger apps</li>
                <li>Select "Conversation Completed" as your trigger</li>
                <li>Paste your API key when prompted for authentication</li>
                <li>Configure your desired actions and activate your Zap</li>
              </ol>
            </div>

            {/* Features */}
            <div className="space-y-3">
              <h4 className="font-medium">Available Triggers</h4>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="p-1 bg-green-100 rounded">
                    <Check className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <h5 className="font-medium text-sm">Conversation Completed</h5>
                    <p className="text-xs text-muted-foreground mt-1">
                      Triggers when a conversation is marked as completed. Includes conversation details, 
                      agent information, client data, form fields, and discovered values.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <Button
                onClick={openZapierDocs}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                Learn about Zapier
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Coming Soon Card */}
        <Card className="bg-gray-50 border-dashed">
          <CardHeader>
            <CardTitle className="text-lg text-gray-600">More Integrations Coming Soon</CardTitle>
            <CardDescription>
              We're working on additional integrations to help you connect FirmAgent with your favorite tools.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-500">
              <div className="text-center">
                <div className="h-8 w-8 bg-gray-300 rounded mx-auto mb-2"></div>
                <span>Slack</span>
              </div>
              <div className="text-center">
                <div className="h-8 w-8 bg-gray-300 rounded mx-auto mb-2"></div>
                <span>HubSpot</span>
              </div>
              <div className="text-center">
                <div className="h-8 w-8 bg-gray-300 rounded mx-auto mb-2"></div>
                <span>Salesforce</span>
              </div>
              <div className="text-center">
                <div className="h-8 w-8 bg-gray-300 rounded mx-auto mb-2"></div>
                <span>Teams</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </SettingsContentWrapper>
  );
};

export default IntegrationsSettingsContent; 