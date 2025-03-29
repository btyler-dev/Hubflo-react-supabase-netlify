
interface CrawlResponse {
  success: boolean;
  status?: string;
  completed?: number;
  total?: number;
  creditsUsed?: number;
  expiresAt?: string;
  data?: any[];
  error?: string;
}

export class FirecrawlService {
  private static API_KEY_STORAGE_KEY = 'firecrawl_api_key';
  
  static saveApiKey(apiKey: string): void {
    localStorage.setItem(this.API_KEY_STORAGE_KEY, apiKey);
    console.log('Firecrawl API key saved successfully');
  }

  static getApiKey(): string | null {
    return localStorage.getItem(this.API_KEY_STORAGE_KEY);
  }

  static async crawlWebsite(url: string): Promise<{ success: boolean; error?: string; data?: any }> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      return { success: false, error: 'API key not found' };
    }

    try {
      console.log('Starting crawl for URL:', url);
      const response = await fetch('https://api.firecrawl.dev/v1/crawl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          url,
          limit: 100,
          scrapeOptions: {
            formats: ['markdown']
          }
        })
      });

      const result = await response.json();
      
      if (!result.success) {
        console.error('Crawl initiation failed:', result);
        return { success: false, error: result.error || 'Failed to initiate website crawl' };
      }

      console.log('Crawl initiated successfully, ID:', result.id);
      return await this.pollCrawlStatus(result.id, apiKey);
    } catch (error) {
      console.error('Error during crawl:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to connect to Firecrawl API' 
      };
    }
  }

  private static async pollCrawlStatus(id: string, apiKey: string): Promise<{ success: boolean; error?: string; data?: any }> {
    console.log('Polling crawl status for ID:', id);
    
    let isCompleted = false;
    let attempts = 0;
    const maxAttempts = 30; // Maximum polling attempts
    
    while (!isCompleted && attempts < maxAttempts) {
      try {
        const response = await fetch(`https://api.firecrawl.dev/v1/crawl/${id}`, {
          headers: {
            'Authorization': `Bearer ${apiKey}`
          }
        });
        
        const result: CrawlResponse = await response.json();
        console.log('Crawl status:', result.status, `(${result.completed}/${result.total})`);
        
        if (result.status === 'completed') {
          console.log('Crawl completed successfully');
          return { success: true, data: result };
        }
        
        if (result.status === 'failed') {
          console.error('Crawl failed:', result);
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

  static async testApiKey(apiKey: string): Promise<boolean> {
    try {
      console.log('Testing Firecrawl API key...');
      const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          url: 'https://example.com',
          formats: ['markdown']
        })
      });

      const result = await response.json();
      return result.success === true;
    } catch (error) {
      console.error('Error testing API key:', error);
      return false;
    }
  }
}
