import { useState } from "react";
import { FirecrawlService } from "@/utils/FirecrawlService";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Globe } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface WebsiteCrawlerProps {
  websiteUrl: string;
  onContentExtracted: (content: string) => void;
}

const WebsiteCrawler = ({
  websiteUrl,
  onContentExtracted,
}: WebsiteCrawlerProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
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
    setError(null);

    try {
      // Log the extraction attempt
      console.log(`Attempting to extract content from: ${websiteUrl}`);

      const result = await FirecrawlService.crawlWebsite(websiteUrl);
      setProgress(90);

      if (result.success && result.data) {
        // Extract markdown content from all crawled pages
        const allContent = result.data.data
          ?.filter((item) => item.markdown)
          .map((item) => item.markdown)
          .join("\n\n---\n\n");

        if (allContent) {
          console.log(
            "Content extracted successfully, length:",
            allContent.length,
          );
          onContentExtracted(allContent);
          toast({
            title: "Content Extracted",
            description:
              "Website content has been successfully extracted and added to the content field.",
          });
        } else {
          console.warn("No content was found in the crawl results");
          setError(
            "The crawl completed successfully, but no content was found.",
          );
          toast({
            title: "No Content Found",
            description:
              "The crawl completed successfully, but no content was found.",
          });
        }
      } else {
        // Always show a user-friendly error message
        const errorMsg =
          result.error ||
          "An unknown error occurred. Please try again or contact support.";
        console.error("Crawl failed:", errorMsg);
        setError(errorMsg);
        toast({
          variant: "destructive",
          title: "Crawl Failed",
          description: errorMsg,
        });
      }
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : "An unexpected error occurred. Please try again.";
      console.error("Unexpected error during crawl:", error);
      setError(errorMsg);
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMsg,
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
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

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

      {isLoading && <Progress value={progress} />}
    </div>
  );
};

export default WebsiteCrawler;
