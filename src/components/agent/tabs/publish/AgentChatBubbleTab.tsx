import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Copy, ExternalLink, Check, Code, Settings, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { copyToClipboard } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import ChatBubble from "@/components/agent/ChatBubble";
import { Tables } from "@/types/database.types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

interface AgentChatBubbleTabProps {
  agent: Tables<"agents">;
  organization?: Tables<"organizations">;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
}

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
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            <CardTitle className="text-lg">Customize Chat Bubble</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="welcomeMessage">Welcome Message</Label>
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
            <p className="text-sm text-muted-foreground">
              This message will appear when users first open the chat bubble.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Embed Code Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code className="h-4 w-4" />
              <CardTitle className="text-lg">Embed Code</CardTitle>
              <Badge variant="secondary" className="text-xs">
                HTML
              </Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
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
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="code" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="code">Embed Code</TabsTrigger>
              <TabsTrigger value="preview">Preview</TabsTrigger>
            </TabsList>

            <TabsContent value="code" className="space-y-4">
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
            </TabsContent>

            <TabsContent value="preview" className="space-y-4">
              <div className="border rounded-lg p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-[200px] relative">
                <div className="text-center text-gray-500 mb-4">
                  <Eye className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">
                    Preview of how your chat bubble will appear
                  </p>
                </div>

                {/* Mock website preview */}
                <div className="bg-white rounded border shadow-sm p-4 relative overflow-hidden">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                    <div className="bg-gray-100 rounded px-2 py-1 text-xs text-gray-600 ml-2">
                      yourwebsite.com
                    </div>
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </div>

                  {/* Chat bubble preview */}
                  <div className="absolute bottom-4 right-4">
                    <div className="bg-blue-600 text-white p-3 rounded-full shadow-lg cursor-pointer hover:bg-blue-700 transition-colors">
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="mt-4 text-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(testUrl, "_blank")}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Test Live Preview
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Additional Information */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2 text-gray-900">✨ Features</h4>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>• Responsive design for all devices</li>
                <li>• Automatic brand color integration</li>
                <li>• Lightweight and fast loading</li>
                <li>• No dependencies required</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2 text-gray-900">
                🔧 Technical Details
              </h4>
              <ul className="space-y-1 text-sm text-gray-600">
                <li>• Works with any website or CMS</li>
                <li>• GDPR compliant</li>
                <li>• Mobile-optimized interface</li>
                <li>• Real-time conversation sync</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentChatBubbleTab;
