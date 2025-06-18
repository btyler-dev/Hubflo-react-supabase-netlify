import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Copy, 
  Globe, 
  Code, 
  Palette,
  Settings,
  RefreshCw,
  CheckCircle,
  ExternalLink
} from "lucide-react";
import { voiceAgentWidgetService, WidgetConfig, WidgetTokenResponse } from "@/services/voiceAgentWidgetService";
import { VoiceAgent } from "@/services/voiceAgentService";

interface VoiceAgentWidgetShareProps {
  agent: VoiceAgent;
  isOpen: boolean;
  onClose: () => void;
  onWidgetPublished?: (agent: VoiceAgent) => void;
}

export function VoiceAgentWidgetShare({ 
  agent, 
  isOpen, 
  onClose, 
  onWidgetPublished 
}: VoiceAgentWidgetShareProps) {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [widgetData, setWidgetData] = useState<WidgetTokenResponse | null>(null);
  const [embedCode, setEmbedCode] = useState("");
  const [widgetConfig, setWidgetConfig] = useState<WidgetConfig>({
    position: 'bottom-right',
    theme: 'modern',
    color: '#12A594',
    size: 'medium',
    greeting: 'Hi! How can I help you today?'
  });

  // Check if widget is already published when component opens
  useEffect(() => {
    if (isOpen && agent.widget_published && agent.widget_jwt_token) {
      // Widget already exists, generate current embed code
      const currentEmbedCode = voiceAgentWidgetService.generateEmbedCode(
        agent.widget_jwt_token,
        agent.vapi_assistant_id!,
        widgetConfig
      );
      setEmbedCode(currentEmbedCode);
      setWidgetData({
        jwt_token: agent.widget_jwt_token,
        assistant_id: agent.vapi_assistant_id!,
        embed_code: currentEmbedCode,
        agent: agent
      });
    }
  }, [isOpen, agent, widgetConfig]);

  // Update embed code when config changes
  useEffect(() => {
    if (widgetData) {
      const newEmbedCode = voiceAgentWidgetService.generateEmbedCode(
        widgetData.jwt_token,
        widgetData.assistant_id,
        widgetConfig
      );
      setEmbedCode(newEmbedCode);
    }
  }, [widgetConfig, widgetData]);

  const handleGenerateWidget = async () => {
    if (!agent.vapi_assistant_id) {
      toast({
        variant: "destructive",
        title: "Agent not published",
        description: "Please publish the agent to VAPI first before creating a widget.",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const { data, error } = await voiceAgentWidgetService.generateWidgetToken(agent.id, widgetConfig);
      
      if (error) {
        throw error;
      }

      if (data) {
        setWidgetData(data);
        setEmbedCode(data.embed_code);
        
        // Call the callback to update the parent component
        if (onWidgetPublished && data.agent) {
          onWidgetPublished(data.agent);
        }

        toast({
          title: "Widget published!",
          description: "Your voice agent widget is now ready to embed on your website.",
        });
      }
    } catch (error) {
      console.error('Error generating widget:', error);
      toast({
        variant: "destructive",
        title: "Failed to publish widget",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateConfig = async () => {
    if (!widgetData) return;

    setIsUpdating(true);
    try {
      const { data, error } = await voiceAgentWidgetService.updateWidgetConfig(agent.id, widgetConfig);
      
      if (error) {
        throw error;
      }

      if (data) {
        setEmbedCode(data.embed_code);
        toast({
          title: "Widget updated!",
          description: "Your embed code has been updated with the new configuration.",
        });
      }
    } catch (error) {
      console.error('Error updating widget config:', error);
      toast({
        variant: "destructive",
        title: "Failed to update widget",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: `${label} copied to clipboard.`,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Failed to copy to clipboard. Please copy manually.",
      });
    }
  };

  const isWidgetPublished = agent.widget_published && agent.widget_jwt_token;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Share Voice Agent Widget
          </DialogTitle>
          <DialogDescription>
            {isWidgetPublished 
              ? "Your widget is published! Customize the appearance and copy the embed code."
              : "Publish your voice agent as a widget that can be embedded on any website."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={isWidgetPublished ? "default" : "secondary"}>
                    {isWidgetPublished ? "Published" : "Not Published"}
                  </Badge>
                  {isWidgetPublished && (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  )}
                </div>
                {!isWidgetPublished && (
                  <Button 
                    onClick={handleGenerateWidget}
                    disabled={isGenerating || !agent.vapi_assistant_id}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Publishing...
                      </>
                    ) : (
                      <>
                        <Globe className="h-4 w-4 mr-2" />
                        Publish Widget
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardHeader>
            {!agent.vapi_assistant_id && (
              <CardContent>
                <div className="text-sm text-gray-600">
                  ⚠️ This agent needs to be published to VAPI before you can create a widget.
                </div>
              </CardContent>
            )}
          </Card>

          {/* Configuration and Code Tabs */}
          {isWidgetPublished && (
            <Tabs defaultValue="configure" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="configure" className="flex items-center gap-2">
                  <Palette className="h-4 w-4" />
                  Configure
                </TabsTrigger>
                <TabsTrigger value="embed" className="flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  Embed Code
                </TabsTrigger>
              </TabsList>

              <TabsContent value="configure" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Widget Appearance</CardTitle>
                    <CardDescription>
                      Customize how your widget will appear on websites
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="position">Position</Label>
                        <Select
                          value={widgetConfig.position}
                          onValueChange={(value: any) => 
                            setWidgetConfig(prev => ({ ...prev, position: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="bottom-right">Bottom Right</SelectItem>
                            <SelectItem value="bottom-left">Bottom Left</SelectItem>
                            <SelectItem value="top-right">Top Right</SelectItem>
                            <SelectItem value="top-left">Top Left</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="theme">Theme</Label>
                        <Select
                          value={widgetConfig.theme}
                          onValueChange={(value: any) => 
                            setWidgetConfig(prev => ({ ...prev, theme: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="modern">Modern</SelectItem>
                            <SelectItem value="minimal">Minimal</SelectItem>
                            <SelectItem value="siri">Siri Style</SelectItem>
                            <SelectItem value="orb">Orb</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="size">Size</Label>
                        <Select
                          value={widgetConfig.size}
                          onValueChange={(value: any) => 
                            setWidgetConfig(prev => ({ ...prev, size: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="small">Small</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="large">Large</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="color">Color</Label>
                        <Input
                          type="color"
                          value={widgetConfig.color}
                          onChange={(e) => 
                            setWidgetConfig(prev => ({ ...prev, color: e.target.value }))
                          }
                          className="h-10 w-full"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="greeting">Greeting Message</Label>
                      <Input
                        value={widgetConfig.greeting}
                        onChange={(e) => 
                          setWidgetConfig(prev => ({ ...prev, greeting: e.target.value }))
                        }
                        placeholder="Hi! How can I help you today?"
                      />
                    </div>

                    <Button 
                      onClick={handleUpdateConfig}
                      disabled={isUpdating}
                      className="w-full"
                    >
                      {isUpdating ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <Settings className="h-4 w-4 mr-2" />
                          Update Widget
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="embed" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">HTML Embed Code</CardTitle>
                    <CardDescription>
                      Copy this code and paste it into your website's HTML
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="relative">
                      <Textarea
                        value={embedCode}
                        readOnly
                        className="min-h-[200px] font-mono text-sm"
                        placeholder="Embed code will appear here..."
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        className="absolute top-2 right-2"
                        onClick={() => copyToClipboard(embedCode, "Embed code")}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => copyToClipboard(embedCode, "Embed code")}
                        className="flex-1"
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Code
                      </Button>
                      
                      {widgetData && (
                        <Button
                          variant="outline"
                          onClick={() => copyToClipboard(widgetData.jwt_token, "JWT token")}
                          className="flex-1"
                        >
                          <Copy className="h-4 w-4 mr-2" />
                          Copy Token
                        </Button>
                      )}
                    </div>

                    <div className="text-sm text-gray-600 space-y-2">
                      <p><strong>How to use:</strong></p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Copy the embed code above</li>
                        <li>Paste it into your website's HTML, preferably before the closing &lt;/body&gt; tag</li>
                        <li>The widget will automatically appear on your website</li>
                        <li>Visitors can click to start a voice conversation</li>
                      </ol>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
} 