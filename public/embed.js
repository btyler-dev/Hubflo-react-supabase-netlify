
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
      z-index: 2147483000;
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
    
    /* Glowing border animation */
    .ai-chat-widget-bubble::before {
      content: '';
      position: absolute;
      inset: -2px;
      border-radius: 50%;
      background: conic-gradient(from 0deg at 50% 50%, transparent 0deg, currentColor 90deg, transparent 180deg);
      animation: ai-chat-widget-rotate 4s linear infinite;
      opacity: 0.6;
    }
    
    .ai-chat-widget-bubble::after {
      content: '';
      position: absolute;
      inset: -2px;
      border-radius: 50%;
      background: conic-gradient(from 180deg at 50% 50%, transparent 0deg, currentColor 90deg, transparent 180deg);
      animation: ai-chat-widget-rotate 4s linear infinite reverse;
      opacity: 0.6;
      animation-delay: -1s;
    }
    
    @keyframes ai-chat-widget-rotate {
      from {
        transform: rotate(0deg);
      }
      to {
        transform: rotate(360deg);
      }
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
      width: 500px;
      max-width: 90vw;
      height: min(704px, 100% - 120px);
      min-height: 120px;
      max-height: 704px;
      background: white;
      border-radius: 16px;
      box-shadow: rgba(0, 0, 0, 0.16) 0px 5px 40px;
      margin-bottom: 1rem;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: ai-chat-widget-scale-in 0.2s ease-out;
      transform-origin: right bottom;
      transition: width 200ms, height 200ms, max-height 200ms, transform 300ms cubic-bezier(0, 1.2, 1, 1), opacity 83ms ease-out;
    }
    
    @media (max-width: 767px) {
      .ai-chat-widget-window {
        width: 100%;
        max-width: 100%;
        height: 100%;
        max-height: none;
        border-radius: 0;
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 2147483001;
        margin-bottom: 0;
        transform-origin: center bottom;
        pointer-events: all;
      }
      
      .ai-chat-widget-container {
        bottom: 20px;
        right: 20px;
      }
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
    
    .ai-chat-widget-banner {
      width: 100%;
      height: 100px;
      overflow: hidden;
    }
    
    .ai-chat-widget-banner img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .ai-chat-widget-disclaimer {
      width: 100%;
      padding: 8px 12px;
      font-size: 12px;
      color: #666;
      background-color: rgba(0, 0, 0, 0.05);
      text-align: center;
    }
    
    .ai-chat-widget-auth-form {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      flex: 1;
      overflow-y: auto;
    }
    
    .ai-chat-widget-form-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    
    .ai-chat-widget-form-group label {
      font-size: 14px;
      font-weight: 500;
      color: #333;
    }
    
    .ai-chat-widget-form-group input {
      padding: 10px 12px;
      border: 1px solid #ddd;
      border-radius: 6px;
      font-size: 14px;
    }
    
    .ai-chat-widget-form-group input:focus {
      outline: none;
      border-color: #060520;
      box-shadow: 0 0 0 2px rgba(6, 5, 32, 0.1);
    }
    
    .ai-chat-widget-submit-button {
      padding: 10px 16px;
      background-color: #060520;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      margin-top: 10px;
      transition: background-color 0.2s;
    }
    
    .ai-chat-widget-submit-button:hover {
      background-color: #0d0b4a;
    }
    
    .ai-chat-widget-submit-button:disabled {
      background-color: #cccccc;
      cursor: not-allowed;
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
  
  // Create content container
  const contentContainer = document.createElement('div');
  contentContainer.style.flex = '1';
  contentContainer.style.display = 'flex';
  contentContainer.style.flexDirection = 'column';
  contentContainer.style.overflow = 'hidden';
  
  chatWindow.appendChild(header);
  chatWindow.appendChild(contentContainer);
  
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
  let authDone = false;
  let iframeCreated = false;
  let agentData = null;
  let organizationData = null;
  
  // Setup event handlers
  bubble.addEventListener('click', function() {
    chatWindow.style.display = 'flex';
    greetingEl.style.display = 'none';
    
    if (agentLoaded) {
      if (!authDone) {
        showAuthForm();
      } else if (!iframeCreated) {
        createIframe();
      }
    }
  });
  
  closeButton.addEventListener('click', function() {
    chatWindow.style.display = 'none';
  });
  
  function createAuthForm() {
    const authForm = document.createElement('form');
    authForm.className = 'ai-chat-widget-auth-form';
    
    const formTitle = document.createElement('h3');
    formTitle.style.fontSize = '18px';
    formTitle.style.fontWeight = 'bold';
    formTitle.style.marginBottom = '4px';
    formTitle.textContent = 'Welcome!';
    authForm.appendChild(formTitle);
    
    const formDescription = document.createElement('p');
    formDescription.style.fontSize = '14px';
    formDescription.style.color = '#666';
    formDescription.style.marginBottom = '16px';
    formDescription.textContent = `Please provide your information to chat with ${agentData?.title || 'the assistant'}`;
    authForm.appendChild(formDescription);
    
    // Name field
    const nameGroup = document.createElement('div');
    nameGroup.className = 'ai-chat-widget-form-group';
    
    const nameLabel = document.createElement('label');
    nameLabel.setAttribute('for', 'ai-chat-widget-name');
    nameLabel.textContent = 'Your Name';
    
    const nameInput = document.createElement('input');
    nameInput.setAttribute('type', 'text');
    nameInput.setAttribute('id', 'ai-chat-widget-name');
    nameInput.setAttribute('placeholder', 'Enter your name');
    nameInput.required = true;
    
    nameGroup.appendChild(nameLabel);
    nameGroup.appendChild(nameInput);
    authForm.appendChild(nameGroup);
    
    // Email field
    const emailGroup = document.createElement('div');
    emailGroup.className = 'ai-chat-widget-form-group';
    
    const emailLabel = document.createElement('label');
    emailLabel.setAttribute('for', 'ai-chat-widget-email');
    emailLabel.textContent = 'Your Email';
    
    const emailInput = document.createElement('input');
    emailInput.setAttribute('type', 'email');
    emailInput.setAttribute('id', 'ai-chat-widget-email');
    emailInput.setAttribute('placeholder', 'Enter your email');
    emailInput.required = true;
    
    emailGroup.appendChild(emailLabel);
    emailGroup.appendChild(emailInput);
    authForm.appendChild(emailGroup);
    
    // Submit button
    const submitButton = document.createElement('button');
    submitButton.className = 'ai-chat-widget-submit-button';
    submitButton.setAttribute('type', 'submit');
    submitButton.textContent = 'Start Chatting';
    authForm.appendChild(submitButton);
    
    // Form submission handler
    authForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      
      if (!name || !email) {
        return;
      }
      
      // Save user info to localStorage
      const userInfo = { name, email };
      localStorage.setItem(`agent_chat_user_${agentId}`, JSON.stringify(userInfo));
      authDone = true;
      
      // Switch to chat iframe
      createIframe();
    });
    
    return authForm;
  }
  
  function showAuthForm() {
    // Clear content container
    contentContainer.innerHTML = '';
    
    // Add organization banner if available
    if (organizationData && organizationData.banner_url) {
      const banner = document.createElement('div');
      banner.className = 'ai-chat-widget-banner';
      
      const bannerImg = document.createElement('img');
      bannerImg.src = organizationData.banner_url;
      bannerImg.alt = `${organizationData.name || 'Organization'} banner`;
      
      banner.appendChild(bannerImg);
      contentContainer.appendChild(banner);
    }
    
    // Add legal disclaimer if available
    if (organizationData && organizationData.legal_disclaimer) {
      const disclaimer = document.createElement('div');
      disclaimer.className = 'ai-chat-widget-disclaimer';
      disclaimer.textContent = organizationData.legal_disclaimer;
      contentContainer.appendChild(disclaimer);
    }
    
    // Add auth form
    const authForm = createAuthForm();
    contentContainer.appendChild(authForm);
  }
  
  function createIframe() {
    // Clear content container
    contentContainer.innerHTML = '';
    
    // Create iframe
    const iframe = document.createElement('iframe');
    iframe.className = 'ai-chat-widget-iframe';
    iframe.src = `${origin}/chat/${agentId}?embed=true`;
    iframe.title = 'Chat';
    
    contentContainer.appendChild(iframe);
    iframeCreated = true;
  }
  
  function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'ai-chat-widget-error';
    errorDiv.textContent = message || 'Unable to load chat. Please try again later.';
    contentContainer.innerHTML = '';
    contentContainer.appendChild(errorDiv);
  }
  
  // Define Supabase Edge Function URL - this is the direct approach that avoids CORS issues
  const supabaseProjectId = 'gvaimfxjrywshlnkxrbi';
  const supabaseFunctionUrl = `https://${supabaseProjectId}.supabase.co/functions/v1/get-public-agent`;
  
  // Improved fetch function with error handling
  function fetchAgentData() {
    console.log(`Fetching agent details from Supabase function: ${supabaseFunctionUrl}?publicId=${agentId}`);
    
    return fetch(`${supabaseFunctionUrl}?publicId=${agentId}`)
      .then(response => {
        if (!response.ok) {
          console.error('Error fetching agent:', response.status, response.statusText);
          
          // For debugging - log the raw response content
          response.clone().text().then(text => {
            console.error('Response body (first 500 chars):', text.substring(0, 500));
          });
          
          throw new Error(`Failed to fetch agent details: ${response.status}`);
        }
        
        return response.json();
      })
      .catch(error => {
        console.error('Error in fetchAgentData:', error);
        throw error;
      });
  }
  
  // Fetch agent details using the direct Supabase function call
  fetchAgentData()
    .then(data => {
      console.log('Agent data received:', data);
      if (data && data.agent) {
        agentLoaded = true;
        agentData = data.agent;
        organizationData = data.organization;
        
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
        bubble.style.color = brandColor; // For the glowing effect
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
        
        // Check if user is already authenticated
        const savedUserData = localStorage.getItem(`agent_chat_user_${agentId}`);
        if (savedUserData) {
          try {
            const userData = JSON.parse(savedUserData);
            if (userData && userData.name && userData.email) {
              authDone = true;
            }
          } catch (e) {
            console.warn('Failed to parse saved user data:', e);
          }
        }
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
