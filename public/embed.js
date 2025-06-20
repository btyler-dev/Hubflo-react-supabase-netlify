/**
 * Embeddable Chat Widget
 * Dynamically inserts a chat widget into any website
 */
(function () {
  const chatContainer = document.getElementsByClassName("ai-chat-widget-container");
  if (chatContainer.length > 0) {
    return;
  }
  
  // Enhanced script element detection that works with GTM
  let scriptElement = document.currentScript;
  
  // Safer fallback for GTM and other dynamic loading scenarios
  if (!scriptElement) {
    // First try to find script with hubflo-specific attributes
    scriptElement = document.querySelector('script[data-agent-id]') ||
                   Array.from(document.scripts).find(s => s.src && s.src.includes('/embed.js'));
    
    // Only use last script as final fallback if no hubflo script found
    if (!scriptElement) {
      const scripts = document.getElementsByTagName("script");
      scriptElement = scripts[scripts.length - 1];
    }
  }

  // Get configuration from data attributes with fallback logic
  let agentId, embedType, welcomeMessage, origin;

  // Method 1: Try to get from current script element first
  if (scriptElement && scriptElement.dataset && scriptElement.dataset.agentId) {
    agentId = scriptElement.dataset.agentId;
    embedType = scriptElement.dataset.type || "bubble";
    welcomeMessage = scriptElement.dataset.welcomeMessage || "Hi! How can I assist you?";
    
    // Try to get origin from script src
    if (scriptElement.src && scriptElement.src.includes('hubflo.ai')) {
      origin = new URL(scriptElement.src).origin;
    }
  } 
  // Method 2: Fallback - look for any script with hubflo agent data
  else {
    const hubfloScript = document.querySelector('script[data-agent-id]') || 
                         Array.from(document.scripts).find(s => s.src && s.src.includes('hubflo.ai'));
    
    if (hubfloScript) {
      agentId = hubfloScript.dataset.agentId;
      embedType = hubfloScript.dataset.type || "bubble";
      welcomeMessage = hubfloScript.dataset.welcomeMessage || "Hi! How can I assist you?";
    }
  }

  // Method 3: GTM-safe global configuration fallback
  if (!agentId && window.hubfloWidgetConfig) {
    agentId = window.hubfloWidgetConfig.agentId;
    embedType = window.hubfloWidgetConfig.type || "bubble";
    welcomeMessage = window.hubfloWidgetConfig.welcomeMessage || "Hi! How can I assist you?";
  }

  // Fallback origin detection for GTM/dynamic loading
  if (!origin) {
    // Check if we're on production or staging
    if (window.location.hostname.includes('hubflo.ai')) {
      origin = 'https://app.hubflo.ai';
    } else if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      // For local development
      origin = window.location.protocol + '//' + window.location.host;
    } else {
      // Default fallback
      origin = 'https://app.hubflo.ai';
    }
  }

  // Debug logging for GTM troubleshooting (only in development)
  if (window.location.hostname === 'localhost' || 
      window.location.hostname === '127.0.0.1' || 
      window.hubfloDebug === true) {
    console.log('Hubflo Widget Debug:', {
      agentId,
      embedType,
      origin,
      scriptElement: !!scriptElement,
      currentScript: !!document.currentScript,
      hostname: window.location.hostname,
      globalConfig: !!window.hubfloWidgetConfig,
      detectionMethod: scriptElement?.dataset?.agentId ? 'currentScript' : 
                       document.querySelector('script[data-agent-id]') ? 'querySelector' : 
                       window.hubfloWidgetConfig ? 'globalConfig' : 'none'
    });
  }

  if (!agentId) {
    console.error("Agent ID is required for the chat widget. Make sure to set data-agent-id attribute.");
    return;
  }

  // Add styles
  const style = document.createElement("style");
  style.textContent = `
    .ai-chat-widget-container {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 2147483000;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    
    .ai-chat-widget-bubble {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background-color: #060520;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      position: relative;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      overflow: hidden;
      transition: transform 0.2s ease-out;
    }
    
    .ai-chat-widget-bubble.hidden {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    
    .ai-chat-widget-container.chat-open .ai-chat-widget-bubble {
      display: none !important;
    }
    
    .ai-chat-widget-bubble:hover {
      transform: scale(1.1);
    }
    
    .ai-chat-widget-bubble img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      position: relative;
      z-index: 2;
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
      position: relative;
      z-index: 2;
    }
    
    .ai-chat-widget-bubble::after {
      content: '';
      position: absolute;
      width: calc(100% + 12px);
      height: calc(100% + 12px);
      top: -6px;
      left: -6px;
      border-radius: 50%;
      background-color: var(--halo-color, rgba(255, 255, 255, 0.2));
      animation: ai-chat-widget-avatar-pulse 2s infinite;
      z-index: 1;
    }
    
    @keyframes ai-chat-widget-avatar-pulse {
      0% {
        transform: scale(1);
        opacity: 1;
      }
      50% {
        transform: scale(1.15);
        opacity: 0.3;
      }
      100% {
        transform: scale(1);
        opacity: 1;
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
      width: 45vw;
      max-width: 45vw;
      min-width: 650px;
      height: 90vh;
      max-height: 90vh;
      background: white;
      border-radius: 16px;
      box-shadow: rgba(0, 0, 0, 0.16) 0px 5px 40px;
      margin-bottom: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: ai-chat-widget-scale-in 0.2s ease-out;
      transform-origin: right bottom;
      transition: width 200ms, height 200ms, max-height 200ms, transform 300ms cubic-bezier(0, 1.2, 1, 1), opacity 83ms ease-out;
      z-index: 2147483001;
      position: fixed;
      bottom: 20px;
      right: 20px;
    }
    
    @media (max-width: 1024px) and (min-width: 768px) {
      /* Tablet/iPad: ensure widget doesn't get too narrow, but handle edge cases */
      .ai-chat-widget-window {
        width: 650px;
        max-width: calc(100vw - 40px);
        min-width: 650px;
        right: 20px;
      }
    }
    
    @media (max-width: 767px) {
      /* Mobile: full screen */
      .ai-chat-widget-window {
        width: 100vw;
        max-width: 100vw;
        min-width: unset;
        height: 100vh;
        max-height: 100vh;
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
        min-height: 80px;
      }
      
      .ai-chat-widget-container {
        bottom: 20px;
        right: 20px;
      }
    }
    
    .ai-chat-widget-header {
      padding: 16px 20px;
      background-color: #060520;
      color: white;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    
    .ai-chat-widget-header-title {
      display: flex;
      align-items: center;
      font-weight: 600;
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
      object-fit: contain;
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
      display: flex;
      flex-direction: column;
      background-color: white;
    }

    /* Force iframe to have proper height - fixes the input floating issue */
    .ai-chat-widget-content-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      position: relative;
      background-color: white;
    }

    /* Ensure the chat input is properly positioned at the bottom of the chat window */
    .ai-chat-widget-input-fixed {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: white;
      border-top: 1px solid rgba(0, 0, 0, 0.1);
      z-index: 10;
    }

    .ai-chat-widget-error {
      padding: 20px;
      text-align: center;
      color: #ff3333;
    }
    
    .ai-chat-widget-chat-icon {
      width: 28px;
      height: 28px;
    }
    
    .ai-chat-widget-footer {
      font-size: 11px;
      color: #757575;
      text-align: center;
      padding: 6px;
      border-top: 1px solid #f0f0f0;
      background-color: #f9f9f9;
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
  const container = document.createElement("div");
  container.className = "ai-chat-widget-container";

  // Create the chat window (initially hidden)
  const chatWindow = document.createElement("div");
  chatWindow.className = "ai-chat-widget-window";
  chatWindow.style.display = "none";

  // Create the header
  const header = document.createElement("div");
  header.className = "ai-chat-widget-header";

  const headerTitle = document.createElement("div");
  headerTitle.className = "ai-chat-widget-header-title";

  const avatar = document.createElement("div");
  avatar.className = "ai-chat-widget-header-avatar";

  const avatarImg = document.createElement("img");
  avatarImg.style.display = "none"; // Hide initially until loaded
  avatar.appendChild(avatarImg);

  const agentNameSpan = document.createElement("span");
  agentNameSpan.textContent = "Assistant";

  headerTitle.appendChild(avatar);
  headerTitle.appendChild(agentNameSpan);

  const closeButton = document.createElement("button");
  closeButton.className = "ai-chat-widget-close";
  closeButton.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  header.appendChild(headerTitle);
  header.appendChild(closeButton);

  // Create content container
  const contentContainer = document.createElement("div");
  contentContainer.className = "ai-chat-widget-content-container";

  chatWindow.appendChild(header);
  chatWindow.appendChild(contentContainer);

  // Create the chat bubble
  const bubble = document.createElement("div");
  bubble.className = "ai-chat-widget-bubble";

  const bubbleImg = document.createElement("img");
  bubbleImg.style.display = "none"; // Hide initially until loaded
  bubble.appendChild(bubbleImg);

  // Create bubble fallback (chat icon)
  const bubbleFallback = document.createElement("div");
  bubbleFallback.className = "ai-chat-widget-bubble-fallback";

  // Message circle SVG for chat icon fallback
  const chatSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  chatSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  chatSvg.setAttribute("width", "28");
  chatSvg.setAttribute("height", "28");
  chatSvg.setAttribute("viewBox", "0 0 24 24");
  chatSvg.setAttribute("fill", "none");
  chatSvg.setAttribute("stroke", "currentColor");
  chatSvg.setAttribute("stroke-width", "2");
  chatSvg.setAttribute("stroke-linecap", "round");
  chatSvg.setAttribute("stroke-linejoin", "round");
  chatSvg.classList.add("ai-chat-widget-chat-icon");

  const chatPath = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "path"
  );
  chatPath.setAttribute(
    "d",
    "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
  );

  chatSvg.appendChild(chatPath);
  bubbleFallback.appendChild(chatSvg);
  bubble.appendChild(bubbleFallback);

  // Create greeting
  const greetingEl = document.createElement("div");
  greetingEl.className = "ai-chat-widget-greeting";
  greetingEl.textContent = welcomeMessage;
  greetingEl.style.display = "none"; // Hide until agent is loaded

  // Add components to container
  container.appendChild(chatWindow);
  container.appendChild(greetingEl);
  container.appendChild(bubble);

  // Add to document
  document.body.appendChild(container);

  // Define variables at a global scope within the IIFE
  let agentLoaded = false;
  let authDone = false;
  let iframeCreated = false;
  let agentData = null;
  let organizationData = null;
  let isChatWindowOpen = false;
  let agentDisplayName = "Assistant"; // Default value that will be updated when agent data is loaded

  // Sanitize brand color to prevent CSS injection
  function sanitizeBrandColor(raw, fallback = "#060520") {
    if (!raw || typeof raw !== 'string') {
      return fallback;
    }
    
    // Test for valid hex color (3 or 6 digits)
    const isValidHex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw);
    return isValidHex ? raw : fallback;
  }

  // Setup event handlers
  bubble.addEventListener("click", function () {
    console.log('Bubble clicked, isChatWindowOpen:', isChatWindowOpen);
    if (isChatWindowOpen) {
      chatWindow.style.display = "none";
      container.classList.remove("chat-open");
      bubble.classList.remove("hidden");
      isChatWindowOpen = false;
      greetingEl.style.display = agentLoaded ? "block" : "none";
      console.log('Chat closed, bubble should be visible');
    } else {
      chatWindow.style.display = "flex";
      container.classList.add("chat-open");
      bubble.classList.add("hidden");
      greetingEl.style.display = "none";
      isChatWindowOpen = true;
      console.log('Chat opened, bubble should be hidden');

      if (agentLoaded) {
        if (!authDone) {
          // Directly use the auth page in an iframe to maintain consistency
          createAuthIframe();
        } else if (!iframeCreated) {
          createChatIframe();
        }
      }
    }
  });

  closeButton.addEventListener("click", function () {
    console.log('Close button clicked');
    chatWindow.style.display = "none";
    container.classList.remove("chat-open");
    bubble.classList.remove("hidden");
    isChatWindowOpen = false;
    if (greetingEl && agentLoaded) {
      greetingEl.style.display = "block";
    }
    console.log('Chat closed via X button, bubble should be visible');
  });

  function createAuthIframe() {
    // Clear content container
    contentContainer.innerHTML = "";

    // Create iframe pointing to the auth page
    const iframe = document.createElement("iframe");
    iframe.className = "ai-chat-widget-iframe";
    iframe.src = `${origin}/auth/${agentId}?embed=true&hideNavBar=true`;
    iframe.title = "Authentication";

    // Define the message handler function to avoid accumulation
    const handleAuthMessage = (event) => {
      if (event.origin !== origin) return;

      // Check if the message is from our auth form
      if (
        event.data &&
        event.data.type === "auth_complete" &&
        event.data.agentId === agentId
      ) {
        // Auth is complete, show chat
        authDone = true;
        // Remove the listener to prevent accumulation
        window.removeEventListener("message", handleAuthMessage);
        createChatIframe();
      }
    };

    // Listen for messages from the iframe
    window.addEventListener("message", handleAuthMessage);

    contentContainer.appendChild(iframe);
  }

  function createChatIframe() {
    // Clear content container
    contentContainer.innerHTML = "";
    
    console.log('Widget: Creating chat iframe for agent', {
      agentId: agentId,
      url: `${origin}/${encodeURIComponent(organizationData?.agent_url)}/${agentId}?embed=true&hideHeader=true&embedBubble=true&hideNavBar=true`
    });

    // Create iframe - NOTE: We now pass hideHeader=true to hide the built-in header
    const iframe = document.createElement("iframe");
    iframe.style.width = "100%";
    iframe.style.height = "100%"; // Restore to full height as the iframe already has the Hubflo attribution
    iframe.style.border = "none";
    iframe.src = `${origin}/${encodeURIComponent(organizationData?.agent_url)}/${agentId}?embed=true&hideHeader=true&embedBubble=true&hideNavBar=true`;
    iframe.title = `Chat with ${agentDisplayName}`;
    iframe.id = "agent-chat-iframe";

    // Debug events for the iframe
    iframe.onload = function() {
      console.log('Widget: Chat iframe loaded');
    };

    iframe.onerror = function(err) {
      console.error('Widget: Chat iframe error:', err);
    };

    // Remove the extra footer since there's already a "Powered by Hubflo" in the iframe
    contentContainer.appendChild(iframe);
    iframeCreated = true;
  }

  function showError(message) {
    const errorDiv = document.createElement("div");
    errorDiv.className = "ai-chat-widget-error";
    errorDiv.textContent =
      message || "Unable to load chat. Please try again later.";
    contentContainer.innerHTML = "";
    contentContainer.appendChild(errorDiv);
  }

  // Define Supabase Edge Function URL - this is the direct approach that avoids CORS issues
  const supabaseProjectId = "gvaimfxjrywshlnkxrbi";
  const supabaseFunctionUrl = `https://${supabaseProjectId}.supabase.co/functions/v1/get-public-agent`;

  // Improved fetch function with error handling
  function fetchAgentData() {
    console.log(
      `Fetching agent details from Supabase function: ${supabaseFunctionUrl}?publicId=${agentId}`
    );

    return fetch(`${supabaseFunctionUrl}?publicId=${agentId}`)
      .then((response) => {
        if (!response.ok) {
          console.error(
            "Error fetching agent:",
            response.status,
            response.statusText
          );

          // For debugging - log the raw response content
          response
            .clone()
            .text()
            .then((text) => {
              console.error(
                "Response body (first 500 chars):",
                text.substring(0, 500)
              );
            });

          throw new Error(`Failed to fetch agent details: ${response.status}`);
        }

        return response.json();
      })
      .catch((error) => {
        console.error("Error in fetchAgentData:", error);
        throw error;
      });
  }

  // Fetch agent details using the direct Supabase function call
  fetchAgentData()
    .then((data) => {
      console.log("Agent data received:", data);
      if (data && data.agent) {
        agentLoaded = true;
        agentData = data.agent;
        organizationData = data.organization;

        // Bubble image priority: agent avatar -> org logo -> icon fallback
        const bubbleImage = data.agent.avatar_url || data.organization?.logo_url || "";
        
        // Header image: organization logo only (no fallback)
        const headerImage = data.organization?.logo_url || "";
        
        // Header text: always organization name
        const headerDisplayName = data.organization?.name || "Assistant";
        
        const brandColor = sanitizeBrandColor(data.organization?.brand_color);
        const agentGreeting = data.agent.welcome_message || welcomeMessage;

        // Update the global variable for use in the iframe title
        agentDisplayName = headerDisplayName;

        // Update UI with agent/organization details
        agentNameSpan.textContent = headerDisplayName;
        greetingEl.textContent = agentGreeting;

        // Update colors
        header.style.backgroundColor = brandColor;
        bubble.style.backgroundColor = brandColor;

        // Update the halo ring color to match brand color - use direct style instead of CSS variable
        const haloColor = brandColor + '66'; // Add 40% opacity
        
        // Apply the halo color directly to the pseudo-element by updating the CSS rule
        const existingStyle = document.querySelector('#ai-chat-widget-halo-style');
        if (existingStyle) {
          existingStyle.remove();
        }
        
        const haloStyle = document.createElement('style');
        haloStyle.id = 'ai-chat-widget-halo-style';
        haloStyle.textContent = `
          .ai-chat-widget-bubble::after {
            content: '';
            position: absolute;
            width: calc(100% + 16px);
            height: calc(100% + 16px);
            top: -8px;
            left: -8px;
            border-radius: 50%;
            background-color: ${haloColor};
            animation: ai-chat-widget-avatar-pulse 2s infinite;
            z-index: 1;
          }
        `;
        document.head.appendChild(haloStyle);

        // Handle header avatar (organization logo only, no fallback)
        if (headerImage) {
          avatarImg.src = headerImage;
          avatarImg.onload = function () {
            avatarImg.style.display = "block";
          };
          avatarImg.onerror = function () {
            console.warn("Failed to load organization logo");
            avatarImg.style.display = "none";
          };
        } else {
          // No organization logo, hide header avatar
          avatarImg.style.display = "none";
        }

        // Handle bubble image (agent avatar -> org logo -> icon fallback)
        if (bubbleImage) {
          bubbleImg.src = bubbleImage;
          bubbleImg.onload = function () {
            bubbleImg.style.display = "block";
            bubbleFallback.style.display = "none";
          };
          bubbleImg.onerror = function () {
            console.warn("Failed to load bubble image, using icon fallback");
            bubbleImg.style.display = "none";
            bubbleFallback.style.display = "flex";
          };
        } else {
          // No bubble image available, use icon fallback
          bubbleImg.style.display = "none";
          bubbleFallback.style.display = "flex";
        }

        // If the brand color is white, adjust text color
        if (brandColor === "#ffffff" || brandColor === "#fff") {
          header.style.color = "#000000";
          bubble.style.color = "#000000";
        }

        // Show greeting bubble
        greetingEl.style.display = "block";

        // Check if user is already authenticated
        const savedUserData = localStorage.getItem(
          `agent_chat_user_${agentId}`
        );
        if (savedUserData) {
          try {
            const userData = JSON.parse(savedUserData);
            if (userData && userData.name && userData.email) {
              authDone = true;
            }
          } catch (e) {
            console.warn("Failed to parse saved user data:", e);
          }
        }
      } else {
        console.error("Invalid response format:", data);
        throw new Error("Invalid agent data received");
      }
    })
    .catch((error) => {
      console.error("Error fetching agent details:", error);
      bubbleFallback.textContent = "!";
      bubble.style.backgroundColor = "#ff3333";

      // Set up error handling for when bubble is clicked
      bubble.addEventListener(
        "click",
        function () {
          if (!iframeCreated) {
            showError(`Agent not found or inactive. (${error.message})`);
          }
        },
        { once: true }
      );
    });
})();
