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

export class FirecrawlService {
  static async crawlWebsite(url: string): Promise<{ success: boolean; error?: string; data?: unknown }> {
    try {
      console.log('Starting crawl for URL:', url);
      
      // Make sure the URL is properly formatted
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }
      
      // Call the edge function to initiate the crawl
      // Ensure the Authorization header uses an environment variable for the key
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (!supabaseAnonKey) {
        console.error("Missing environment variable: VITE_SUPABASE_ANON_KEY");
        return { success: false, error: "Supabase anonymous key not configured" };
      }
      
      const response = await fetch('https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/firecrawl-crawl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseAnonKey}`
        },
        body: JSON.stringify({ url, limit: 10 })
      });

      // Log the raw response status
      console.log('Crawl request response status:', response.status);
      
      // Try to get the response text for debugging
      const responseText = await response.text();
      console.log('Crawl request response:', responseText.substring(0, 500));

      // Check if the response is ok before trying to parse JSON
      if (!response.ok) {
        console.error('Crawl request failed:', response.status, responseText);
        return { 
          success: false, 
          error: `Failed to start crawl: ${response.status} ${response.statusText}. Details: ${responseText.substring(0, 500)}` 
        };
      }
      
      // Try to parse the JSON
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (e) {
        console.error('Failed to parse response:', e, 'Response text:', responseText);
        return {
          success: false,
          error: 'Failed to parse response from Firecrawl service'
        };
      }
      
      if (!result.success) {
        console.error('Crawl initiation failed:', result);
        return { success: false, error: result.error || 'Failed to initiate website crawl' };
      }

      console.log('Crawl initiated successfully, ID:', result.id);
      return await this.pollCrawlStatus(result.id);
    } catch (error) {
      console.error('Error during crawl:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to connect to Firecrawl API' 
      };
    }
  }

  private static async pollCrawlStatus(id: string): Promise<{ success: boolean; error?: string; data?: unknown }> {
    console.log('Polling crawl status for ID:', id);
    
    let isCompleted = false;
    let attempts = 0;
    const maxAttempts = 30; // Maximum polling attempts
    
    while (!isCompleted && attempts < maxAttempts) {
      try {
        // Use environment variable for the key in poll requests too
        const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
        if (!supabaseAnonKey) {
          console.error("Missing environment variable: VITE_SUPABASE_ANON_KEY");
          return { success: false, error: "Supabase anonymous key not configured" };
        }
        
        const response = await fetch(`https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/firecrawl-status/${id}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseAnonKey}`
          }
        });
        
        // Log the raw response for debugging
        console.log('Status check response status:', response.status);
        
        // Check if the response is ok before trying to parse JSON
        if (!response.ok) {
          const errorText = await response.text();
          console.error('Status check failed:', response.status, errorText);
          return { 
            success: false, 
            error: `Failed to check status: ${response.status} ${response.statusText}` 
          };
        }
        
        const responseText = await response.text();
        console.log('Status check response:', responseText.substring(0, 500));
        
        let result: CrawlResponse;
        try {
          result = JSON.parse(responseText);
        } catch (e) {
          console.error('Failed to parse status response:', e);
          return {
            success: false,
            error: 'Failed to parse status response from Firecrawl service'
          };
        }
        
        console.log('Crawl status:', result.status, `(${result.completed}/${result.total})`);
        
        if (result.status === 'completed') {
          console.log('Crawl completed successfully');
          isCompleted = true;
          return { success: true, data: result };
        }
        
        if (result.status === 'failed') {
          console.error('Crawl failed:', result);
          isCompleted = true;
          return { success: false, error: 'Crawl failed' };
        }
        
        // Wait before polling again
        await new Promise(resolve => setTimeout(resolve, 3000));
        attempts++;
      } catch (error) {
        console.error('Error polling crawl status:', error);
        return { 
          success: false, 
          error: error instanceof Error ? error.message : 'Failed to check crawl status' 
        };
      }
    }
    
    if (attempts >= maxAttempts) {
      return { success: false, error: 'Timeout while waiting for crawl to complete' };
    }
    
    return { success: false, error: 'Unknown error occurred during crawl' };
  }
}
