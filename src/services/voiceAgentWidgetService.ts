import { supabase } from "@/integrations/supabase/client";

export interface WidgetConfig {
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  theme?: 'modern' | 'minimal' | 'siri' | 'orb';
  color?: string;
  size?: 'small' | 'medium' | 'large';
  greeting?: string;
}

export interface WidgetTokenResponse {
  jwt_token: string;
  assistant_id: string;
  embed_code: string;
  agent: any;
}

export const voiceAgentWidgetService = {
  // Generate widget token and embed code
  async generateWidgetToken(agentId: string, config?: WidgetConfig): Promise<{
    data: WidgetTokenResponse | null;
    error: Error | null;
  }> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        return { data: null, error: new Error('User not authenticated') };
      }

      const response = await fetch(`${supabase.supabaseUrl}/functions/v1/voice-agent-service/${agentId}/widget-token`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config || {}),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return { data: result.data, error: null };
    } catch (error) {
      console.error('Failed to generate widget token:', error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error('Unknown error')
      };
    }
  },

  // Update widget configuration (regenerates embed code with same token)
  async updateWidgetConfig(agentId: string, config: WidgetConfig): Promise<{
    data: { embed_code: string } | null;
    error: Error | null;
  }> {
    try {
      // Get the current agent to retrieve the JWT token
      const { data: agent, error: fetchError } = await supabase
        .from('voice_agents')
        .select('widget_jwt_token, vapi_assistant_id')
        .eq('id', agentId)
        .single();

      if (fetchError || !agent) {
        return { data: null, error: new Error('Voice agent not found') };
      }

      if (!agent.widget_jwt_token) {
        return { data: null, error: new Error('Widget not published yet') };
      }

      // Generate new embed code with existing token
      const embedCode = this.generateEmbedCode(agent.widget_jwt_token, agent.vapi_assistant_id, config);
      
      return { data: { embed_code: embedCode }, error: null };
    } catch (error) {
      console.error('Failed to update widget config:', error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error('Unknown error')
      };
    }
  },

  // Generate embed code manually (for UI updates)
  generateEmbedCode(jwtToken: string, assistantId: string, config: WidgetConfig = {}): string {
    const {
      position = "bottom-right",
      theme = "modern",
      color = "#12A594",
      size = "medium",
      greeting = "Hi! How can I help you today?"
    } = config;

    return `<script>
  var vapiInstance = null;
  const assistant = "${assistantId}";
  const apiKey = "${jwtToken}";
  const buttonConfig = {
    position: "${position}",
    theme: "${theme}",
    color: "${color}",
    size: "${size}",
    greeting: "${greeting}"
  };

  (function (d, t) {
    var g = document.createElement(t),
      s = d.getElementsByTagName(t)[0];
    g.src =
      "https://cdn.jsdelivr.net/gh/VapiAI/html-script-tag@latest/dist/assets/index.js";
    g.defer = true;
    g.async = true;
    s.parentNode.insertBefore(g, s);

    g.onload = function () {
      vapiInstance = window.vapiSDK.run({
        apiKey: apiKey,
        assistant: assistant,
        config: buttonConfig,
      });
    };
  })(document, "script");
</script>`;
  },

  // Check if widget is published
  async isWidgetPublished(agentId: string): Promise<{
    data: boolean | null;
    error: Error | null;
  }> {
    try {
      const { data: agent, error } = await supabase
        .from('voice_agents')
        .select('widget_published, widget_jwt_token')
        .eq('id', agentId)
        .single();

      if (error) {
        return { data: null, error };
      }

      return { data: agent?.widget_published || false, error: null };
    } catch (error) {
      console.error('Failed to check widget status:', error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error('Unknown error')
      };
    }
  }
}; 