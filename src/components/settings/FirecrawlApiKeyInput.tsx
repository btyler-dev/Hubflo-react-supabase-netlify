
import { useState } from "react";
import { FirecrawlService } from "@/utils/FirecrawlService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

const FirecrawlApiKeyInput = () => {
  const [apiKey, setApiKey] = useState(FirecrawlService.getApiKey() || '');
  const [isTesting, setIsTesting] = useState(false);
  const { toast } = useToast();

  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) {
      toast({
        variant: "destructive",
        title: "API Key Required",
        description: "Please enter a valid Firecrawl API key.",
      });
      return;
    }

    setIsTesting(true);
    try {
      const isValid = await FirecrawlService.testApiKey(apiKey);
      
      if (isValid) {
        FirecrawlService.saveApiKey(apiKey);
        toast({
          title: "API Key Saved",
          description: "Firecrawl API key has been saved successfully.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Invalid API Key",
          description: "The provided API key is invalid or could not be verified.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to verify API key. Please try again.",
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-2 mb-4">
      <h3 className="text-sm font-medium">Firecrawl API Key</h3>
      <div className="flex gap-2">
        <Input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Enter your Firecrawl API key"
          className="flex-1"
        />
        <Button 
          onClick={handleSaveApiKey} 
          disabled={isTesting}
        >
          {isTesting ? (
            <span className="flex items-center gap-2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Testing
            </span>
          ) : "Save Key"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Your API key is stored locally in your browser and is never sent to our servers.
      </p>
    </div>
  );
};

export default FirecrawlApiKeyInput;
