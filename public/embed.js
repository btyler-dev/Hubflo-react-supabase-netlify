
/**
 * Embeddable Chat Widget
 * Dynamically inserts a chat widget into any website
 */
(function() {
  // Get the script element that loaded this script
  const scriptElement = document.currentScript || (function() {
    const scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  // Get configuration from data attributes
  const agentId = scriptElement.dataset.agentId;
  const embedType = scriptElement.dataset.type || 'bubble';
  const greeting = scriptElement.dataset.greeting || 'Hi! How can I assist you?';
  
  if (!agentId) {
    console.error('Agent ID is required for the chat widget');
    return;
  }

  // Get the origin of the script for loading resources
  const scriptSrc = scriptElement.src;
  const origin = new URL(scriptSrc).origin;
  
  // Add styles
  const style = document.createElement('style');
  style.textContent = `
    .ai-chat-widget-container {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    
    .ai-chat-widget-bubble {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background-color: #060520;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      position: relative;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      overflow: hidden;
    }
    
    .ai-chat-widget-bubble img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .ai-chat-widget-bubble-fallback {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 500;
      font-size: 18px;
    }
    
    .ai-chat-widget-bubble-pulse {
      position: absolute;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      background-color: #060520;
      opacity: 0.7;
      animation: ai-chat-widget-pulse 2s infinite;
    }
    
    .ai-chat-widget-greeting {
      background-color: white;
      color: #333;
      padding: 8px 14px;
      border-radius: 18px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      margin-bottom: 10px;
      max-width: 240px;
      position: relative;
      animation: ai-chat-widget-fade-in 0.3s ease-out;
    }
    
    .ai-chat-widget-greeting::after {
      content: '';
      position: absolute;
      bottom: -8px;
      right: 20px;
      width: 16px;
      height: 16px;
      background-color: white;
      transform: rotate(45deg);
    }
    
    .ai-chat-widget-window {
      width: 370px;
      max-width: 90vw;
      height: 70vh;
      max-height: 600px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      margin-bottom: 1rem;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: ai-chat-widget-scale-in 0.2s ease-out;
    }
    
    .ai-chat-widget-header {
      padding: 16px;
      background-color: #060520;
      color: white;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    
    .ai-chat-widget-header-title {
      display: flex;
      align-items: center;
    }
    
    .ai-chat-widget-header-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      margin-right: 10px;
      overflow: hidden;
      background-color: #060520;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 500;
    }
    
    .ai-chat-widget-header-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .ai-chat-widget-close {
      padding: 4px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      color: white;
    }
    
    .ai-chat-widget-close:hover {
      background-color: rgba(255, 255, 255, 0.2);
    }
    
    .ai-chat-widget-iframe {
      flex: 1;
      border: none;
      width: 100%;
      height: 100%;
    }

    .ai-chat-widget-error {
      padding: 20px;
      text-align: center;
      color: #ff3333;
    }
    
    @keyframes ai-chat-widget-pulse {
      0% {
        transform: scale(1);
        opacity: 0.7;
      }
      70% {
        transform: scale(1.1);
        opacity: 0;
      }
      100% {
        transform: scale(1);
        opacity: 0;
      }
    }
    
    @keyframes ai-chat-widget-fade-in {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    
    @keyframes ai-chat-widget-scale-in {
      from {
        opacity: 0;
        transform: scale(0.95);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }
  `;
  document.head.appendChild(style);

  // Create widget container
  const container = document.createElement('div');
  container.className = 'ai-chat-widget-container';
  
  // Create the chat window (initially hidden)
  const chatWindow = document.createElement('div');
  chatWindow.className = 'ai-chat-widget-window';
  chatWindow.style.display = 'none';
  
  // Create the header
  const header = document.createElement('div');
  header.className = 'ai-chat-widget-header';
  
  const headerTitle = document.createElement('div');
  headerTitle.className = 'ai-chat-widget-header-title';
  
  const avatar = document.createElement('div');
  avatar.className = 'ai-chat-widget-header-avatar';
  
  const avatarImg = document.createElement('img');
  avatarImg.style.display = 'none'; // Hide initially until loaded
  avatar.appendChild(avatarImg);
  
  const agentNameSpan = document.createElement('span');
  agentNameSpan.textContent = 'Assistant';
  
  headerTitle.appendChild(avatar);
  headerTitle.appendChild(agentNameSpan);
  
  const closeButton = document.createElement('button');
  closeButton.className = 'ai-chat-widget-close';
  closeButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
  
  header.appendChild(headerTitle);
  header.appendChild(closeButton);
  
  // Create iframe container
  const iframeContainer = document.createElement('div');
  iframeContainer.style.flex = '1';
  iframeContainer.style.display = 'flex';
  iframeContainer.style.flexDirection = 'column';
  
  chatWindow.appendChild(header);
  chatWindow.appendChild(iframeContainer);
  
  // Create the chat bubble
  const bubble = document.createElement('div');
  bubble.className = 'ai-chat-widget-bubble';
  
  const bubbleImg = document.createElement('img');
  bubbleImg.style.display = 'none'; // Hide initially until loaded
  bubble.appendChild(bubbleImg);
  
  // Create bubble fallback (initials)
  const bubbleFallback = document.createElement('div');
  bubbleFallback.className = 'ai-chat-widget-bubble-fallback';
  bubbleFallback.textContent = 'AI';
  bubble.appendChild(bubbleFallback);
  
  // Create the pulse effect
  const pulse = document.createElement('div');
  pulse.className = 'ai-chat-widget-bubble-pulse';
  bubble.appendChild(pulse);
  
  // Create greeting
  const greetingEl = document.createElement('div');
  greetingEl.className = 'ai-chat-widget-greeting';
  greetingEl.textContent = greeting;
  greetingEl.style.display = 'none'; // Hide until agent is loaded
  
  // Add components to container
  container.appendChild(chatWindow);
  container.appendChild(greetingEl);
  container.appendChild(bubble);
  
  // Add to document
  document.body.appendChild(container);

  let agentLoaded = false;
  let iframeCreated = false;
  
  // Setup event handlers
  bubble.addEventListener('click', function() {
    chatWindow.style.display = 'flex';
    greetingEl.style.display = 'none';
    
    if (!iframeCreated && agentLoaded) {
      createIframe();
    }
  });
  
  closeButton.addEventListener('click', function() {
    chatWindow.style.display = 'none';
  });
  
  function createIframe() {
    // Create iframe if agent loaded successfully
    const iframe = document.createElement('iframe');
    iframe.className = 'ai-chat-widget-iframe';
    iframe.src = `${origin}/chat/${agentId}?embed=true`;
    iframe.title = 'Chat';
    iframe.style.flex = '1';
    iframe.style.border = 'none';
    iframeContainer.innerHTML = ''; // Clear any error messages
    iframeContainer.appendChild(iframe);
    iframeCreated = true;
  }
  
  function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'ai-chat-widget-error';
    errorDiv.textContent = message || 'Unable to load chat. Please try again later.';
    iframeContainer.innerHTML = '';
    iframeContainer.appendChild(errorDiv);
  }
  
  // CORS proxy configuration
  const useCorsProxy = true; // Always use proxy to avoid CORS issues
  const corsProxyUrl = 'https://corsproxy.io/?';
  
  // Construct the API URL - direct or through CORS proxy
  function buildApiUrl(path) {
    const directUrl = `${origin}${path}`;
    return useCorsProxy ? `${corsProxyUrl}${encodeURIComponent(directUrl)}` : directUrl;
  }
  
  // Improved fetch function with CORS proxy fallback
  function fetchWithFallback(url, options = {}) {
    const apiUrl = buildApiUrl(`/api/public-agent/${agentId}`);
    console.log(`Fetching agent details from ${apiUrl}`);
    
    return fetch(apiUrl, options)
      .then(response => {
        if (!response.ok) {
          console.error('Error fetching agent:', response.status, response.statusText);
          
          // For debugging - log the raw response content
          response.clone().text().then(text => {
            console.error('Response body (first 500 chars):', text.substring(0, 500));
          });
          
          throw new Error(`Failed to fetch agent details: ${response.status}`);
        }
        
        // Try to get content type header
        const contentType = response.headers.get('content-type');
        console.log('Response content type:', contentType);
        
        // Handle response based on content
        return response.text().then(text => {
          try {
            // Try to clean up potential HTML response
            // If the response is wrapped in pre tags (common in our API)
            if (text.includes('<pre>') && text.includes('</pre>')) {
              const match = text.match(/<pre>([\s\S]*?)<\/pre>/);
              if (match && match[1]) {
                text = match[1].trim();
              }
            } 
            // If the response is pure HTML, look for JSON-like structure
            else if (text.startsWith('<!DOCTYPE') || text.startsWith('<html')) {
              const jsonMatch = text.match(/(\{[\s\S]*\})/);
              if (jsonMatch && jsonMatch[1]) {
                text = jsonMatch[1].trim();
              }
            }
            
            // Now try to parse as JSON
            return JSON.parse(text);
          } catch (e) {
            console.error('Failed to parse response as JSON:', e);
            console.error('Raw response text (first 500 chars):', text.substring(0, 500));
            throw new Error('Invalid JSON response format');
          }
        });
      })
      .catch(error => {
        console.error('Error in fetchWithFallback:', error);
        
        // If we're not already using the CORS proxy, try again with it
        if (!url.includes(corsProxyUrl)) {
          console.log('Retrying with CORS proxy...');
          const proxyUrl = corsProxyUrl + encodeURIComponent(url);
          return fetch(proxyUrl, options).then(response => {
            return response.text().then(text => {
              try {
                return JSON.parse(text);
              } catch (e) {
                console.error('Failed to parse proxy response as JSON:', e);
                throw new Error('Invalid JSON format from proxy');
              }
            });
          });
        }
        
        throw error;
      });
  }
  
  // Fetch agent details using the improved fetch function
  fetchWithFallback(`${origin}/api/public-agent/${agentId}`)
    .then(data => {
      console.log('Agent data received:', data);
      if (data && data.agent) {
        agentLoaded = true;
        const agentName = data.agent.title || 'Assistant';
        const avatarUrl = data.agent.avatar_url || '';
        const brandColor = data.organization?.brand_color || '#060520';
        const agentGreeting = data.agent.greeting || greeting;
        
        // Update UI with agent details
        agentNameSpan.textContent = agentName;
        greetingEl.textContent = agentGreeting;
        
        // Update colors
        header.style.backgroundColor = brandColor;
        bubble.style.backgroundColor = brandColor;
        pulse.style.backgroundColor = brandColor;
        
        // Handle the avatar image
        if (avatarUrl) {
          avatarImg.src = avatarUrl;
          avatarImg.onload = function() {
            avatarImg.style.display = 'block';
            bubbleImg.src = avatarUrl;
            bubbleImg.style.display = 'block';
            bubbleFallback.style.display = 'none';
          };
          avatarImg.onerror = function() {
            // If avatar fails to load, keep using the fallback
            console.warn('Failed to load avatar image');
          };
        } else {
          // Set fallback text avatar
          bubbleFallback.textContent = agentName.substring(0, 2).toUpperCase();
          avatar.textContent = agentName.substring(0, 2).toUpperCase();
        }
        
        // If the brand color is white, adjust text color
        if (brandColor === '#ffffff' || brandColor === '#fff') {
          header.style.color = '#000000';
          bubble.style.color = '#000000';
          pulse.style.backgroundColor = '#e0e0e0';
        }

        // Show greeting bubble
        greetingEl.style.display = 'block';
      } else {
        console.error('Invalid response format:', data);
        throw new Error('Invalid agent data received');
      }
    })
    .catch(error => {
      console.error('Error fetching agent details:', error);
      bubbleFallback.textContent = '!';
      bubble.style.backgroundColor = '#ff3333';
      
      // Set up error handling for when bubble is clicked
      bubble.addEventListener('click', function() {
        if (!iframeCreated) {
          showError(`Agent not found or inactive. (${error.message})`);
        }
      }, { once: true });
    });
})();
