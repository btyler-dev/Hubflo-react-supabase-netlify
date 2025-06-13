interface CrawlResponse {
  success: boolean;
  status?: string;
  completed?: number;
  total?: number;
  creditsUsed?: number;
  expiresAt?: string;
  data?: unknown[];
  error?: string;
  details?: string;
}

function mapCrawlErrorToUserMessage(error?: string): string {
  if (!error) return "An unknown error occurred. Please try again.";
  if (error.includes("rate limited"))
    return "The website crawl service is currently rate limited. Please try again in a few minutes.";
  if (error.includes("timed out"))
    return "The website crawl service timed out. The website may be slow or blocking crawlers. Please try again later or check the website.";
  if (error.includes("currently unavailable"))
    return "The website crawl service is temporarily unavailable. Please try again later.";
  if (
    error.includes("not available") ||
    error.includes("Could not reach webhook")
  )
    return "The system is misconfigured. Please contact support.";
  if (error.includes("Invalid request"))
    return "The website URL or input is invalid. Please check and try again.";
  if (error.includes("parse website crawl service response"))
    return "The website crawl service returned an unexpected response. Please try again later or contact support.";
  if (error.includes("API key not configured"))
    return "The system is missing configuration. Please contact support.";
  if (error.includes("Supabase URL not configured"))
    return "The system is missing configuration. Please contact support.";
  if (error.includes("Failed to process website"))
    return "Failed to process the website. The site may be blocking crawlers or is not reachable.";
  if (error.includes("Failed to create knowledge item"))
    return "Could not save the website to your knowledge base. Please try again.";
  if (error.includes("Authentication required"))
    return "You must be logged in to crawl a website.";
  return error;
}

export class FirecrawlService {
  async crawlWebsite(
    url: string,
  ): Promise<{ success: boolean; error?: string; data?: unknown }> {
    try {
      console.log("Starting crawl for URL:", url);

      // Make sure the URL is properly formatted
      if (!url.startsWith("http://") && !url.startsWith("https://")) {
        url = "https://" + url;
      }

      // Call the edge function to initiate the crawl
      // Ensure the Authorization header uses an environment variable for the key
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (!supabaseAnonKey) {
        console.error("Missing environment variable: VITE_SUPABASE_ANON_KEY");
        return {
          success: false,
          error: mapCrawlErrorToUserMessage(
            "Supabase anonymous key not configured",
          ),
        };
      }

      const response = await fetch(
        "https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/firecrawl-crawl",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
          body: JSON.stringify({ url, limit: 10 }),
        },
      );

      // Log the raw response status
      console.log("Crawl request response status:", response.status);

      // Try to get the response text for debugging
      const responseText = await response.text();
      console.log("Crawl request response:", responseText.substring(0, 500));

      // Check if the response is ok before trying to parse JSON
      if (!response.ok) {
        console.error("Crawl request failed:", response.status, responseText);
        let errorMsg =
          "Failed to start crawl: " +
          response.status +
          " " +
          response.statusText +
          ". Details: " +
          responseText.substring(0, 500);
        try {
          const parsed = JSON.parse(responseText);
          if (parsed && parsed.error) errorMsg = parsed.error;
        } catch {}
        return {
          success: false,
          error: mapCrawlErrorToUserMessage(errorMsg),
        };
      }

      // Try to parse the JSON
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (e) {
        console.error(
          "Failed to parse response:",
          e,
          "Response text:",
          responseText,
        );
        return {
          success: false,
          error: mapCrawlErrorToUserMessage(
            "Failed to parse response from Firecrawl service",
          ),
        };
      }

      if (!result.success) {
        console.error("Crawl initiation failed:", result);
        return {
          success: false,
          error: mapCrawlErrorToUserMessage(
            result.error || "Failed to initiate website crawl",
          ),
        };
      }

      console.log("Crawl initiated successfully, ID:", result.id);
      return await this.pollCrawlStatus(result.id);
    } catch (error) {
      console.error("Error during crawl:", error);
      return {
        success: false,
        error: mapCrawlErrorToUserMessage(
          error instanceof Error
            ? error.message
            : "Failed to connect to Firecrawl API",
        ),
      };
    }
  }

  private async pollCrawlStatus(
    id: string,
  ): Promise<{ success: boolean; error?: string; data?: unknown }> {
    console.log("Polling crawl status for ID:", id);

    let isCompleted = false;
    let attempts = 0;
    const maxAttempts = 30; // Maximum polling attempts

    while (!isCompleted && attempts < maxAttempts) {
      try {
        // Use environment variable for the key in poll requests too
        const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
        if (!supabaseAnonKey) {
          console.error("Missing environment variable: VITE_SUPABASE_ANON_KEY");
          return {
            success: false,
            error: mapCrawlErrorToUserMessage(
              "Supabase anonymous key not configured",
            ),
          };
        }

        const response = await fetch(
          `https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/firecrawl-status/${id}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${supabaseAnonKey}`,
            },
          },
        );

        // Log the raw response for debugging
        console.log("Status check response status:", response.status);

        // Check if the response is ok before trying to parse JSON
        if (!response.ok) {
          const errorText = await response.text();
          console.error("Status check failed:", response.status, errorText);
          let errorMsg = `Failed to check status: ${response.status} ${response.statusText}`;
          try {
            const parsed = JSON.parse(errorText);
            if (parsed && parsed.error) errorMsg = parsed.error;
          } catch {}
          return {
            success: false,
            error: mapCrawlErrorToUserMessage(errorMsg),
          };
        }

        const responseText = await response.text();
        console.log("Status check response:", responseText.substring(0, 500));

        let result: CrawlResponse;
        try {
          result = JSON.parse(responseText);
        } catch (e) {
          console.error("Failed to parse status response:", e);
          return {
            success: false,
            error: mapCrawlErrorToUserMessage(
              "Failed to parse status response from Firecrawl service",
            ),
          };
        }

        console.log(
          "Crawl status:",
          result.status,
          `(${result.completed}/${result.total})`,
        );

        if (result.status === "completed") {
          console.log("Crawl completed successfully");
          isCompleted = true;
          return { success: true, data: result };
        }

        if (result.status === "failed") {
          console.error("Crawl failed:", result);
          isCompleted = true;
          return {
            success: false,
            error: mapCrawlErrorToUserMessage("Crawl failed"),
          };
        }

        // Wait before polling again
        await new Promise((resolve) => setTimeout(resolve, 3000));
        attempts++;
      } catch (error) {
        console.error("Error polling crawl status:", error);
        return {
          success: false,
          error: mapCrawlErrorToUserMessage(
            error instanceof Error
              ? error.message
              : "Failed to check crawl status",
          ),
        };
      }
    }

    if (attempts >= maxAttempts) {
      return {
        success: false,
        error: mapCrawlErrorToUserMessage(
          "Timeout while waiting for crawl to complete",
        ),
      };
    }

    return {
      success: false,
      error: mapCrawlErrorToUserMessage("Unknown error occurred during crawl"),
    };
  }
}
