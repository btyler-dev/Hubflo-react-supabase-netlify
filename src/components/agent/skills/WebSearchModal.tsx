import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { WebSearchSettings, generateWebSearchInstructions } from "@/types/webSearchSettings";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { Globe, Building, Link, Info, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNavigate } from "react-router-dom";

interface KnowledgeItem {
  id: string;
  title: string;
  url: string | null;
}

interface WebSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSettings: WebSearchSettings;
  onSave: (settings: WebSearchSettings) => Promise<boolean>;
}

const WebSearchModal: React.FC<WebSearchModalProps> = ({
  isOpen,
  onClose,
  initialSettings,
  onSave,
}) => {
  const { organization } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<WebSearchSettings>(initialSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [organizationLinks, setOrganizationLinks] = useState<KnowledgeItem[]>([]);
  const [isLoadingLinks, setIsLoadingLinks] = useState(false);
  const [organizationWebsite, setOrganizationWebsite] = useState<string | null>(null);
  
  // Debug organization data to check website
  console.log("Organization data:", organization);
  console.log("Organization website from context:", organization?.website);
  
  // Get organization website from database if not in context
  useEffect(() => {
    const fetchOrganizationDetails = async () => {
      if (!organization?.id) return;
      
      try {
        // Always fetch the latest organization row so that we avoid stale cache issues
        const { data, error } = await supabase
          .from("organizations")
          .select("website, contact_info")
          .eq("id", organization.id)
          .single();

        if (error) {
          console.error("Error fetching organization website (Supabase):", error);
        }

        // Supabase may return contact_info as a JSON object (or string). Safely extract website
        let contactWebsite: string | null = null;
        if (data?.contact_info) {
          try {
            const contactObj = typeof data.contact_info === 'string' ? JSON.parse(data.contact_info) : data.contact_info;
            if (contactObj && typeof contactObj.website === 'string') {
              contactWebsite = contactObj.website;
            }
          } catch (jsonErr) {
            console.error('Error parsing contact_info JSON:', jsonErr);
          }
        }

        const freshWebsite: string | null = data?.website ?? null;

        // Prefer freshly fetched website, fall back to context value
        const finalWebsite = freshWebsite 
          || organization.website 
          || contactWebsite 
          || (organization.contact_info && (organization.contact_info as any).website) 
          || null;
        console.log("Resolved organization website:", finalWebsite);
        setOrganizationWebsite(finalWebsite);
      } catch (err) {
        console.error("Unexpected error fetching organization website:", err);
      }
    };
    
    if (isOpen) {
      fetchOrganizationDetails();
    }
  }, [organization?.id, organization?.website, isOpen]);
  
  // Load organization links
  useEffect(() => {
    const fetchOrganizationLinks = async () => {
      if (!organization?.id) return;
      
      setIsLoadingLinks(true);
      try {
        // Fetch knowledge items with URLs
        const { data, error } = await supabase
          .from("knowledge_items")
          .select("id, title, url")
          .eq("organization_id", organization.id)
          .not("url", "is", null)
          .eq("is_active", true);
          
        if (error) throw error;
        
        setOrganizationLinks(data as KnowledgeItem[]);
      } catch (error) {
        console.error("Error fetching organization links:", error);
        toast.error("Failed to load organization links");
      } finally {
        setIsLoadingLinks(false);
      }
    };
    
    if (isOpen) {
      fetchOrganizationLinks();
    }
  }, [organization?.id, isOpen]);
  
  // Reset settings when the modal is opened
  useEffect(() => {
    if (isOpen) {
      setSettings(initialSettings);
    }
  }, [isOpen, initialSettings]);
  
  const handleSave = async () => {
    setIsSaving(true);
    try {
      const success = await onSave(settings);
      if (success) {
        onClose();
      } else {
        toast.error("Failed to save web search settings");
      }
    } catch (error) {
      console.error("Error saving web search settings:", error);
      toast.error("An error occurred while saving settings");
    } finally {
      setIsSaving(false);
    }
  };
  
  const toggleLinkSelection = (url: string) => {
    setSettings(prev => {
      const selectedLinks = [...prev.selected_links];
      
      if (selectedLinks.includes(url)) {
        return {
          ...prev,
          selected_links: selectedLinks.filter(link => link !== url)
        };
      } else {
        return {
          ...prev, 
          selected_links: [...selectedLinks, url]
        };
      }
    });
  };
  
  // Navigate to knowledge base page
  const openKnowledgeBase = () => {
    navigate("/knowledge");
    onClose(); // Close the modal
  };
  
  // Check if website is available
  const hasWebsite = !!organizationWebsite;
  
  // Generate preview instructions
  const instructionsPreview = generateWebSearchInstructions(
    settings,
    organizationWebsite
  );
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">Configure Web Search</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 pr-4 -mr-4">
          <div className="space-y-6 py-2">
            {/* Google Web Search Toggle */}
            <div className="flex flex-col space-y-4">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-blue-100 rounded-md text-blue-600">
                  <Globe className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="google-search" className="text-base font-medium">
                      Google Web Search
                    </Label>
                    <Switch
                      id="google-search"
                      checked={settings.google_search}
                      onCheckedChange={(checked) => 
                        setSettings(prev => ({ ...prev, google_search: checked }))
                      }
                    />
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Allow your agent to search the entire web for information
                  </p>
                </div>
              </div>
            </div>
            
            {/* Company Website Toggle */}
            <div className="flex flex-col space-y-4">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-emerald-100 rounded-md text-emerald-600">
                  <Building className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="company-website" className="text-base font-medium">
                      Search Company Website
                    </Label>
                    <Switch
                      id="company-website"
                      checked={settings.company_website}
                      onCheckedChange={(checked) => 
                        setSettings(prev => ({ ...prev, company_website: checked }))
                      }
                      disabled={!hasWebsite}
                    />
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Allow your agent to search your company website
                    {!hasWebsite && (
                      <span className="text-amber-600 block mt-1">
                        Set your website URL in Organization Settings first
                      </span>
                    )}
                  </p>
                  {hasWebsite && (
                    <div className="mt-2">
                      <Badge variant="outline" className="text-xs bg-slate-50">
                        {organizationWebsite}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Organization Links */}
            <div className="flex flex-col space-y-4">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-purple-100 rounded-md text-purple-600">
                  <Link className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-medium">
                      Additional Website Links
                    </Label>
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="flex items-center gap-1 text-xs"
                      onClick={openKnowledgeBase}
                    >
                      <ExternalLink className="h-3 w-3" />
                      Manage Links
                    </Button>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Select additional websites that your agent can search
                  </p>
                  
                  {isLoadingLinks ? (
                    <div className="py-4 text-center text-gray-500">
                      Loading links...
                    </div>
                  ) : organizationLinks.length === 0 ? (
                    <div className="py-4 text-center text-gray-500 border border-dashed rounded-md mt-2">
                      <p>No website links found</p>
                      <p className="text-xs mt-1">
                        Add links in your <Button onClick={openKnowledgeBase} variant="link" className="h-auto p-0 text-xs">Knowledge Base</Button> to make them available here
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="mt-3 space-y-2">
                        {organizationLinks.map((item) => item.url && (
                          <div key={item.id} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id={`link-${item.id}`}
                              checked={settings.selected_links.includes(item.url)}
                              onChange={() => toggleLinkSelection(item.url!)}
                              className="rounded text-primary focus:ring-primary"
                            />
                            <Label 
                              htmlFor={`link-${item.id}`}
                              className="text-sm font-normal cursor-pointer"
                            >
                              {item.title}
                              <span className="text-xs text-gray-500 block truncate max-w-sm">
                                {item.url}
                              </span>
                            </Label>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 text-left">
                        <p className="text-xs text-gray-500">
                          Add more links in your <Button onClick={openKnowledgeBase} variant="link" className="h-auto p-0 text-xs">Knowledge Base</Button>
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>
        
        <DialogFooter className="mt-6">
          <Button 
            variant="outline" 
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save Settings"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WebSearchModal; 