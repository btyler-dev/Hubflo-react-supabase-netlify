
import { useState } from "react";
import { FirecrawlService } from "@/utils/FirecrawlService";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Globe } from "lucide-react";

interface WebsiteCrawlerProps {
  websiteUrl: string;
  onContentExtracted: (content: string) => void;
}

const WebsiteCrawler = ({ websiteUrl, onContentExtracted }: WebsiteCrawlerProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  const handleCrawl = async () => {
    if (!websiteUrl) {
      toast({
        variant: "destructive",
        title: "Website URL Required",
        description: "Please enter a valid website URL before crawling.",
      });
      return;
    }

    setIsLoading(true);
    setProgress(10);

    try {
      // Log the extraction attempt
      console.log(`Attempting to extract content from: ${websiteUrl}`);
      
      const result = await FirecrawlService.crawlWebsite(websiteUrl);
      setProgress(90);
      
      if (result.success && result.data) {
        // Extract markdown content from all crawled pages
        const allContent = result.data.data
          ?.filter(item => item.markdown)
          .map(item => item.markdown)
          .join("\n\n---\n\n");
        
        if (allContent) {
          console.log("Content extracted successfully, length:", allContent.length);
          onContentExtracted(allContent);
          toast({
            title: "Content Extracted",
            description: "Website content has been successfully extracted and added to the content field.",
          });
        } else {
          console.warn("No content was found in the crawl results");
          toast({
            title: "No Content Found",
            description: "The crawl completed successfully, but no content was found.",
          });
        }
      } else {
        console.error("Crawl failed:", result.error);
        toast({
          variant: "destructive",
          title: "Crawl Failed",
          description: result.error || "Failed to crawl website. Please try again.",
        });
      }
    } catch (error) {
      console.error("Unexpected error during crawl:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "An unexpected error occurred. Please try again.",
      });
    } finally {
      setIsLoading(false);
      setProgress(100);
      // Reset progress after a delay
      setTimeout(() => setProgress(0), 1000);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Button
          onClick={handleCrawl}
          disabled={isLoading || !websiteUrl}
          className="w-full"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Crawling Website...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              Extract Content from Website
            </span>
          )}
        </Button>
        
        {progress > 0 && (
          <div className="mt-2">
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {isLoading ? "Crawling website..." : "Completed"}
            </p>
          </div>
        )}
        
        <p className="text-xs text-muted-foreground mt-2">
          This will extract content from your website and add it to the content field above.
          The crawling process may take a few minutes depending on the size of your website.
        </p>
      </div>
    </div>
  );
};

export default WebsiteCrawler;
