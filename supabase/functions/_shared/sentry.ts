import * as Sentry from "npm:@sentry/deno";

// Initialize Sentry for Edge Functions
let sentryInitialized = false;

export function initSentry() {
  // Only initialize once per function execution
  if (sentryInitialized) {
    return;
  }

  const SENTRY_DSN = Deno.env.get("SENTRY_DSN");
  
  if (!SENTRY_DSN) {
    console.warn("SENTRY_DSN not found. Skipping Sentry initialization.");
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    // Disable default integrations due to Deno.serve scope issues
    defaultIntegrations: false,
    // Performance monitoring - lower in production
    tracesSampleRate: Deno.env.get("ENVIRONMENT") === "production" ? 0.1 : 1.0,
    profilesSampleRate: Deno.env.get("ENVIRONMENT") === "production" ? 0.1 : 1.0,
    // Environment info
    environment: Deno.env.get("ENVIRONMENT") || "development",
    // Enable debug in development
    debug: Deno.env.get("ENVIRONMENT") !== "production",
  });

  // Set region and execution_id as custom tags
  Sentry.setTag("region", Deno.env.get("SB_REGION"));
  Sentry.setTag("execution_id", Deno.env.get("SB_EXECUTION_ID"));
  Sentry.setTag("app", "firmagent-edge-functions");

  sentryInitialized = true;
}

// Helper function to capture exceptions with scope isolation
export function captureException(error: Error, context?: Record<string, any>) {
  return Sentry.withScope((scope) => {
    // Add function-specific context
    if (context) {
      Object.entries(context).forEach(([key, value]) => {
        scope.setContext(key, value);
      });
    }
    
    // Add execution context
    scope.setContext("execution", {
      region: Deno.env.get("SB_REGION"),
      execution_id: Deno.env.get("SB_EXECUTION_ID"),
      timestamp: new Date().toISOString(),
    });

    Sentry.captureException(error);
  });
}

// Helper function to capture messages with scope isolation
export function captureMessage(
  message: string, 
  level: "fatal" | "error" | "warning" | "info" | "debug" = "info",
  context?: Record<string, any>
) {
  return Sentry.withScope((scope) => {
    if (context) {
      Object.entries(context).forEach(([key, value]) => {
        scope.setContext(key, value);
      });
    }

    scope.setContext("execution", {
      region: Deno.env.get("SB_REGION"),
      execution_id: Deno.env.get("SB_EXECUTION_ID"),
      timestamp: new Date().toISOString(),
    });

    Sentry.captureMessage(message, level);
  });
}

// Helper function to add breadcrumbs with scope isolation
export function addBreadcrumb(
  message: string,
  category: string,
  data?: Record<string, any>
) {
  return Sentry.withScope((scope) => {
    scope.addBreadcrumb({
      message,
      category,
      data,
      level: "info",
      timestamp: Date.now() / 1000,
    });
  });
}

// Helper function to set user context with scope isolation
export function setUser(user: { id: string; email?: string; [key: string]: any }) {
  return Sentry.withScope((scope) => {
    scope.setUser(user);
  });
}

// Wrapper function for handling Edge Function requests with Sentry
export function withSentry<T>(
  functionName: string,
  handler: (req: Request) => Promise<Response>
) {
  return async (req: Request): Promise<Response> => {
    // Initialize Sentry for this function
    initSentry();

    // Set function context
    Sentry.setTag("function_name", functionName);
    
    return Sentry.withScope(async (scope) => {
      scope.setContext("request", {
        method: req.method,
        url: req.url,
        headers: Object.fromEntries(req.headers.entries()),
      });

      try {
        const response = await handler(req);
        
        // Log successful execution
        addBreadcrumb(
          `Function ${functionName} executed successfully`,
          "function_execution",
          { status: response.status }
        );

        return response;
      } catch (error) {
        const errorObj = error instanceof Error ? error : new Error(String(error));
        
        // Capture the error with full context
        captureException(errorObj, {
          function_name: functionName,
          request_info: {
            method: req.method,
            url: req.url,
          },
        });

        // Return error response
        return new Response(
          JSON.stringify({ 
            error: "Internal server error",
            message: errorObj.message,
            function: functionName
          }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
    });
  };
} 