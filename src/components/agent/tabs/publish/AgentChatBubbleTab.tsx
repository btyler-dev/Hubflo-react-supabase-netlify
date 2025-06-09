import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Copy, ExternalLink, Check, Code, Settings, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { copyToClipboard } from "@/lib/utils";
import { Database } from "@/integrations/supabase/types";

type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

interface AgentChatBubbleTabProps {
  agent: Tables<"agents">;
  organization?: Tables<"organizations">;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
}

// Simple block component that matches agent details styling
const DetailBlock: React.FC<{
  icon: React.ReactNode;
  title: string;
  iconBgColor?: string;
  iconTextColor?: string;
  children: React.ReactNode;
}> = ({
  icon,
  title,
  iconBgColor = "bg-amber-100",
  iconTextColor = "text-amber-500",
  children
}) => {
  return (
    <Card className="border rounded-lg">
      <CardContent className="p-6">
        <div className="space-y-6">
          <div className="flex items-center gap-2 mb-4">
            <div className={`p-2 ${iconBgColor} rounded-md ${iconTextColor}`}>
              {icon}
            </div>
            <h3 className="text-lg font-medium">{title}</h3>
          </div>
          {children}
        </div>
      </CardContent>
    </Card>
  );
};

const AgentChatBubbleTab: React.FC<AgentChatBubbleTabProps> = ({
  agent,
  organization,
  updateAgent,
}) => {
  const [welcomeMessage, setWelcomeMessage] = useState(
    agent.welcome_message || "Hi! How can I assist you?",
  );
  const [isUpdating, setIsUpdating] = useState(false);
  const [testUrl, setTestUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    // Generate a test link for the chat bubble
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : "";
    const protocol = window.location.protocol;

    setTestUrl(
      `${protocol}//${hostname}${port}/preview-bubble/${agent.public_id}`,
    );
  }, [agent.public_id]);

  const handleUpdateWelcomeMessage = async () => {
    setIsUpdating(true);
    try {
      const success = await updateAgent({ welcome_message: welcomeMessage });
      if (success) {
        toast({
          title: "Welcome message updated",
          description: "Your chat bubble welcome message has been updated.",
        });
      } else {
        throw new Error("Failed to update welcome message");
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Update failed",
        description:
          "There was a problem updating your welcome message. Please try again.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const generateEmbedCode = () => {
    const scriptCode = `<script 
  src="${origin}/embed.js" 
  data-agent-id="${agent.public_id}" 
  data-type="bubble" 
  data-welcome-message="${welcomeMessage.replace(/'/g, "\\'")}"
></script>`;

    return scriptCode;
  };

  const handleCopyEmbedCode = () => {
    copyToClipboard(generateEmbedCode(), "Embed code copied to clipboard!");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Welcome Message Configuration */}
      <DetailBlock 
        icon={<Settings className="h-5 w-5" />}
        title="Customize Chat Bubble"
        iconBgColor="bg-blue-100"
        iconTextColor="text-blue-500"
      >
        <div className="space-y-2">
          <Label htmlFor="welcomeMessage" className="text-sm font-medium text-gray-700">Welcome Message</Label>
          <div className="flex gap-2">
            <Input
              id="welcomeMessage"
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              placeholder="Hi! How can I assist you?"
              className="flex-1"
            />
            <Button
              onClick={handleUpdateWelcomeMessage}
              disabled={isUpdating}
            >
              {isUpdating ? "Saving..." : "Save"}
            </Button>
          </div>
          <p className="text-sm text-gray-600">
            This message will appear when users first open the chat bubble.
          </p>
        </div>
      </DetailBlock>

      {/* Embed Code Section */}
      <DetailBlock 
        icon={<Code className="h-5 w-5" />}
        title="Embed Code"
        iconBgColor="bg-green-100"
        iconTextColor="text-green-500"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              HTML
            </Badge>
          </div>
          
          <div className="relative">
            <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm font-mono border">
              <code className="language-html">{generateEmbedCode()}</code>
            </pre>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyEmbedCode}
              className="absolute top-2 right-2 h-8 w-8 p-0 hover:bg-gray-700"
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-400" />
              ) : (
                <Copy className="h-4 w-4 text-gray-400" />
              )}
            </Button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleCopyEmbedCode}
              className={copied ? "bg-green-50 border-green-200" : ""}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 mr-2 text-green-600" />
                  <span className="text-green-600">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Code
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => window.open(testUrl, "_blank")}
            >
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </Button>
          </div>

          {/* Installation Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-3 flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              Quick Installation
            </h4>
            <ol className="space-y-2 text-sm text-blue-800">
              <li className="flex items-start gap-2">
                <span className="bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center mt-0.5 font-medium">
                  1
                </span>
                <span>Copy the embed code above</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center mt-0.5 font-medium">
                  2
                </span>
                <span>
                  Paste it before the closing{" "}
                  <code className="bg-blue-100 px-1 rounded">
                    &lt;/body&gt;
                  </code>{" "}
                  tag in your website
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center mt-0.5 font-medium">
                  3
                </span>
                <span>
                  The chat bubble will appear automatically in the
                  bottom-right corner
                </span>
              </li>
            </ol>
          </div>
        </div>
      </DetailBlock>
    </div>
  );
};

export default AgentChatBubbleTab;
