export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      agent_chat_history: {
        Row: {
          agent_id: string
          id: string
          last_message_at: string | null
          message_count: number | null
          session_id: string
          started_at: string | null
          user_id: string | null
        }
        Insert: {
          agent_id: string
          id?: string
          last_message_at?: string | null
          message_count?: number | null
          session_id: string
          started_at?: string | null
          user_id?: string | null
        }
        Update: {
          agent_id?: string
          id?: string
          last_message_at?: string | null
          message_count?: number | null
          session_id?: string
          started_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_chat_history_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_agent_chat"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_chat_users: {
        Row: {
          created_at: string | null
          created_by_email: string | null
          email: string | null
          id: string
          is_anonymous: boolean | null
          metadata: Json | null
          name: string | null
          organization_id: string | null
          phone: string | null
          pre_session_fields: Json | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by_email?: string | null
          email?: string | null
          id?: string
          is_anonymous?: boolean | null
          metadata?: Json | null
          name?: string | null
          organization_id?: string | null
          phone?: string | null
          pre_session_fields?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by_email?: string | null
          email?: string | null
          id?: string
          is_anonymous?: boolean | null
          metadata?: Json | null
          name?: string | null
          organization_id?: string | null
          phone?: string | null
          pre_session_fields?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_chat_users_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_usage_stats: {
        Row: {
          agent_id: string
          conversations_count: number | null
          date: string
          id: string
          messages_count: number | null
          tokens_used: number | null
        }
        Insert: {
          agent_id: string
          conversations_count?: number | null
          date: string
          id?: string
          messages_count?: number | null
          tokens_used?: number | null
        }
        Update: {
          agent_id?: string
          conversations_count?: number | null
          date?: string
          id?: string
          messages_count?: number | null
          tokens_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_usage_stats_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_agent_usage"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          agent_name: string | null
          ai_creation_prompt: string | null
          ai_temperature: number | null
          allow_file_search: Json | null
          allow_web_search: Json | null
          avatar_url: string | null
          banner: string | null
          category: string | null
          contact_info: Json | null
          conversation_starters: string[] | null
          created_at: string
          created_by: string
          description: string | null
          fts: unknown | null
          goal: string | null
          hidden_template_instructions: string | null
          id: string
          industry_id: string | null
          instructions: string | null
          is_active: boolean | null
          is_public: boolean | null
          is_template: boolean | null
          notification_email: string | null
          notification_webhook_url: string | null
          organization_id: string
          persona_id: string | null
          public_id: string | null
          restrictions: string | null
          skills_scheduling: Json | null
          splash_page_subtitle: string | null
          splash_page_title: string | null
          start_button_text: string | null
          template_source_id: string | null
          thank_you_message: string | null
          title: string
          updated_at: string
          welcome_message: string | null
        }
        Insert: {
          agent_name?: string | null
          ai_creation_prompt?: string | null
          ai_temperature?: number | null
          allow_file_search?: Json | null
          allow_web_search?: Json | null
          avatar_url?: string | null
          banner?: string | null
          category?: string | null
          contact_info?: Json | null
          conversation_starters?: string[] | null
          created_at?: string
          created_by: string
          description?: string | null
          fts?: unknown | null
          goal?: string | null
          hidden_template_instructions?: string | null
          id?: string
          industry_id?: string | null
          instructions?: string | null
          is_active?: boolean | null
          is_public?: boolean | null
          is_template?: boolean | null
          notification_email?: string | null
          notification_webhook_url?: string | null
          organization_id: string
          persona_id?: string | null
          public_id?: string | null
          restrictions?: string | null
          skills_scheduling?: Json | null
          splash_page_subtitle?: string | null
          splash_page_title?: string | null
          start_button_text?: string | null
          template_source_id?: string | null
          thank_you_message?: string | null
          title: string
          updated_at?: string
          welcome_message?: string | null
        }
        Update: {
          agent_name?: string | null
          ai_creation_prompt?: string | null
          ai_temperature?: number | null
          allow_file_search?: Json | null
          allow_web_search?: Json | null
          avatar_url?: string | null
          banner?: string | null
          category?: string | null
          contact_info?: Json | null
          conversation_starters?: string[] | null
          created_at?: string
          created_by?: string
          description?: string | null
          fts?: unknown | null
          goal?: string | null
          hidden_template_instructions?: string | null
          id?: string
          industry_id?: string | null
          instructions?: string | null
          is_active?: boolean | null
          is_public?: boolean | null
          is_template?: boolean | null
          notification_email?: string | null
          notification_webhook_url?: string | null
          organization_id?: string
          persona_id?: string | null
          public_id?: string | null
          restrictions?: string | null
          skills_scheduling?: Json | null
          splash_page_subtitle?: string | null
          splash_page_title?: string | null
          start_button_text?: string | null
          template_source_id?: string | null
          thank_you_message?: string | null
          title?: string
          updated_at?: string
          welcome_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agents_template_source_id_fkey"
            columns: ["template_source_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_agent_persona"
            columns: ["persona_id"]
            isOneToOne: false
            referencedRelation: "personas"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_field_values: {
        Row: {
          conversation_id: string | null
          created_at: string | null
          field_id: string | null
          id: string
          updated_at: string | null
          value: string | null
        }
        Insert: {
          conversation_id?: string | null
          created_at?: string | null
          field_id?: string | null
          id?: string
          updated_at?: string | null
          value?: string | null
        }
        Update: {
          conversation_id?: string | null
          created_at?: string | null
          field_id?: string | null
          id?: string
          updated_at?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_field_values_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_field_values_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "form_fields"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          agent_chat_user_id: string | null
          agent_id: string
          created_at: string
          id: string
          state: string
          summary: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          agent_chat_user_id?: string | null
          agent_id: string
          created_at?: string
          id?: string
          state?: string
          summary?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          agent_chat_user_id?: string | null
          agent_id?: string
          created_at?: string
          id?: string
          state?: string
          summary?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_agent_chat_user_id_fkey"
            columns: ["agent_chat_user_id"]
            isOneToOne: false
            referencedRelation: "agent_chat_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      form_fields: {
        Row: {
          agent_id: string | null
          created_at: string | null
          description: string | null
          field_key: string
          field_type: string
          id: string
          instructions: string | null
          is_required: boolean | null
          options: string[] | null
          position: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          created_at?: string | null
          description?: string | null
          field_key: string
          field_type?: string
          id?: string
          instructions?: string | null
          is_required?: boolean | null
          options?: string[] | null
          position?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          created_at?: string | null
          description?: string | null
          field_key?: string
          field_type?: string
          id?: string
          instructions?: string | null
          is_required?: boolean | null
          options?: string[] | null
          position?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "form_fields_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_items: {
        Row: {
          content: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          file_name: string | null
          file_path: string | null
          file_size: number | null
          file_type: string | null
          id: string
          is_active: boolean | null
          organization_id: string
          title: string
          type: string
          updated_at: string | null
          url: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          is_active?: boolean | null
          organization_id: string
          title: string
          type: string
          updated_at?: string | null
          url?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          is_active?: boolean | null
          organization_id?: string
          title?: string
          type?: string
          updated_at?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          openai_message_id: string | null
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          openai_message_id?: string | null
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          openai_message_id?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          active_agents_count: number | null
          agent_url: string
          ai_information_fetch_status: string | null
          banner_url: string | null
          brand_color: string | null
          business_overview: string | null
          chat_background: string | null
          company_size: string | null
          contact_info: Json | null
          conversations_reset_date: string | null
          conversations_this_month: number | null
          country: string | null
          created_at: string | null
          current_period_end: string | null
          default_persona_id: string | null
          display_hubflo_branding: boolean | null
          files_count: number | null
          general_instructions: string | null
          general_restrictions: string | null
          id: string
          industry_id: string | null
          is_super_admin: boolean | null
          knowledge_items_count: number | null
          legal_disclaimer: string | null
          logo_url: string | null
          name: string
          onboarding_meta: Json | null
          onboarding_profile: Json | null
          plan_id: string | null
          referral_source: string | null
          response_length: string | null
          response_length_description: string | null
          services_overview: string | null
          storage_usage_mb: number | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_status: string | null
          tone_of_voice: string | null
          tone_of_voice_description: string | null
          updated_at: string | null
          website: string | null
          website_content: string | null
        }
        Insert: {
          active_agents_count?: number | null
          agent_url?: string
          ai_information_fetch_status?: string | null
          banner_url?: string | null
          brand_color?: string | null
          business_overview?: string | null
          chat_background?: string | null
          company_size?: string | null
          contact_info?: Json | null
          conversations_reset_date?: string | null
          conversations_this_month?: number | null
          country?: string | null
          created_at?: string | null
          current_period_end?: string | null
          default_persona_id?: string | null
          display_hubflo_branding?: boolean | null
          files_count?: number | null
          general_instructions?: string | null
          general_restrictions?: string | null
          id?: string
          industry_id?: string | null
          is_super_admin?: boolean | null
          knowledge_items_count?: number | null
          legal_disclaimer?: string | null
          logo_url?: string | null
          name: string
          onboarding_meta?: Json | null
          onboarding_profile?: Json | null
          plan_id?: string | null
          referral_source?: string | null
          response_length?: string | null
          response_length_description?: string | null
          services_overview?: string | null
          storage_usage_mb?: number | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          tone_of_voice?: string | null
          tone_of_voice_description?: string | null
          updated_at?: string | null
          website?: string | null
          website_content?: string | null
        }
        Update: {
          active_agents_count?: number | null
          agent_url?: string
          ai_information_fetch_status?: string | null
          banner_url?: string | null
          brand_color?: string | null
          business_overview?: string | null
          chat_background?: string | null
          company_size?: string | null
          contact_info?: Json | null
          conversations_reset_date?: string | null
          conversations_this_month?: number | null
          country?: string | null
          created_at?: string | null
          current_period_end?: string | null
          default_persona_id?: string | null
          display_hubflo_branding?: boolean | null
          files_count?: number | null
          general_instructions?: string | null
          general_restrictions?: string | null
          id?: string
          industry_id?: string | null
          is_super_admin?: boolean | null
          knowledge_items_count?: number | null
          legal_disclaimer?: string | null
          logo_url?: string | null
          name?: string
          onboarding_meta?: Json | null
          onboarding_profile?: Json | null
          plan_id?: string | null
          referral_source?: string | null
          response_length?: string | null
          response_length_description?: string | null
          services_overview?: string | null
          storage_usage_mb?: number | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          tone_of_voice?: string | null
          tone_of_voice_description?: string | null
          updated_at?: string | null
          website?: string | null
          website_content?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_default_persona_id_fkey"
            columns: ["default_persona_id"]
            isOneToOne: false
            referencedRelation: "personas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizations_industry_id_fkey"
            columns: ["industry_id"]
            isOneToOne: false
            referencedRelation: "industries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizations_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          organization_id: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          organization_id?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          organization_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rules: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          then_action: string
          updated_at: string | null
          when_condition: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          then_action: string
          updated_at?: string | null
          when_condition: string
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          then_action?: string
          updated_at?: string | null
          when_condition?: string
        }
        Relationships: [
          {
            foreignKeyName: "rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      seed_rules: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          then_action: string
          updated_at: string | null
          when_condition: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          then_action: string
          updated_at?: string | null
          when_condition: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          then_action?: string
          updated_at?: string | null
          when_condition?: string
        }
        Relationships: []
      }
      template_categories: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      plans: {
        Row: {
          id: string
          name: string
          is_active: boolean
          stripe_price_id: string
          stripe_product_id: string
          monthly_price: number
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          is_active?: boolean
          stripe_price_id: string
          stripe_product_id: string
          monthly_price: number
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          is_active?: boolean
          stripe_price_id?: string
          stripe_product_id?: string
          monthly_price?: number
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      plan_features: {
        Row: {
          id: string
          plan_id: string
          max_active_agents: number | null
          max_conversations_per_month: number
          max_knowledge_items: number | null
          max_files: number | null
          max_storage_mb: number
          can_human_escalation: boolean
          can_web_search: boolean
          can_collect_files: boolean
          can_collect_phone: boolean
          can_multi_language: boolean
          can_remove_powered_by: boolean
          can_custom_domain: boolean
          has_custom_onboarding: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          plan_id: string
          max_active_agents?: number | null
          max_conversations_per_month: number
          max_knowledge_items?: number | null
          max_files?: number | null
          max_storage_mb: number
          can_human_escalation?: boolean
          can_web_search?: boolean
          can_collect_files?: boolean
          can_collect_phone?: boolean
          can_multi_language?: boolean
          can_remove_powered_by?: boolean
          can_custom_domain?: boolean
          has_custom_onboarding?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          plan_id?: string
          max_active_agents?: number | null
          max_conversations_per_month?: number
          max_knowledge_items?: number | null
          max_files?: number | null
          max_storage_mb?: number
          can_human_escalation?: boolean
          can_web_search?: boolean
          can_collect_files?: boolean
          can_collect_phone?: boolean
          can_multi_language?: boolean
          can_remove_powered_by?: boolean
          can_custom_domain?: boolean
          has_custom_onboarding?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_features_plan_id_fkey"
            columns: ["plan_id"]
            referencedRelation: "plans"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_organization: {
        Args: { org_name: string; user_id: string }
        Returns: undefined
      }
      get_organization_by_id: {
        Args: { org_id: string }
        Returns: {
          banner_url: string | null
          brand_color: string | null
          business_overview: string | null
          contact_info: Json | null
          created_at: string | null
          general_instructions: string | null
          general_restrictions: string | null
          id: string
          is_super_admin: boolean | null
          legal_disclaimer: string | null
          logo_url: string | null
          name: string
          response_length: string | null
          response_length_description: string | null
          services_overview: string | null
          tone_of_voice: string | null
          tone_of_voice_description: string | null
          updated_at: string | null
          website: string | null
          website_content: string | null
        }[]
      }
      get_public_knowledge: {
        Args: { org_id: string }
        Returns: {
          content: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          file_name: string | null
          file_path: string | null
          file_size: number | null
          file_type: string | null
          id: string
          is_active: boolean | null
          organization_id: string
          title: string
          type: string
          updated_at: string | null
          url: string | null
        }[]
      }
      get_public_rules: {
        Args: { org_id: string }
        Returns: {
          created_at: string | null
          id: string
          organization_id: string
          then_action: string
          updated_at: string | null
          when_condition: string
        }[]
      }
      is_super_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      user_belongs_to_organization: {
        Args: { org_id: string }
        Returns: boolean
      }
    }
    Enums: {
      message_sender_type: "ai" | "user" | "agent_chat_user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
