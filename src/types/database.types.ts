export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
          email: string | null
          id: string
          is_anonymous: boolean | null
          metadata: Json | null
          name: string | null
          phone: string | null
          updated_at: string | null
          pre_session_fields: Json | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_anonymous?: boolean | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          updated_at?: string | null
          pre_session_fields?: Json | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_anonymous?: boolean | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          updated_at?: string | null
          pre_session_fields?: Json | null
        }
        Relationships: []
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
          allow_web_search: string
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
          id: string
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
          thank_you_message: string | null
          title: string
          updated_at: string
          welcome_message: string | null
        }
        Insert: {
          agent_name?: string | null
          ai_creation_prompt?: string | null
          allow_web_search?: string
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
          id?: string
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
          thank_you_message?: string | null
          title: string
          updated_at?: string
          welcome_message?: string | null
        }
        Update: {
          agent_name?: string | null
          ai_creation_prompt?: string | null
          allow_web_search?: string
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
          id?: string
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
          thank_you_message?: string | null
          title?: string
          updated_at?: string
          welcome_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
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
      conversation_discovered_values: {
        Row: {
          conversation_id: string
          created_at: string | null
          id: string
          key_name: string
          updated_at: string | null
          value: string
        }
        Insert: {
          conversation_id: string
          created_at?: string | null
          id?: string
          key_name: string
          updated_at?: string | null
          value: string
        }
        Update: {
          conversation_id?: string
          created_at?: string | null
          id?: string
          key_name?: string
          updated_at?: string | null
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_discovered_values_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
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
      embeddings: {
        Row: {
          content: string
          document_type: string | null
          embedding: string | null
          id: string
          source: string | null
        }
        Insert: {
          content: string
          document_type?: string | null
          embedding?: string | null
          id?: string
          source?: string | null
        }
        Update: {
          content?: string
          document_type?: string | null
          embedding?: string | null
          id?: string
          source?: string | null
        }
        Relationships: []
      }
      form_fields: {
        Row: {
          agent_id: string | null
          created_at: string | null
          field_type: string
          id: string
          instructions: string | null
          is_required: boolean | null
          position: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          created_at?: string | null
          field_type?: string
          id?: string
          instructions?: string | null
          is_required?: boolean | null
          position?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          created_at?: string | null
          field_type?: string
          id?: string
          instructions?: string | null
          is_required?: boolean | null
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
          ai_file_id: string | null
          ai_processed: boolean | null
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
          ai_file_id?: string | null
          ai_processed?: boolean | null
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
          ai_file_id?: string | null
          ai_processed?: boolean | null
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
          metadata: Json | null
          openai_message_id: string | null
          sender_id: string | null
          sender_type: Database["public"]["Enums"]["message_sender_type"] | null
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          metadata?: Json | null
          openai_message_id?: string | null
          sender_id?: string | null
          sender_type?:
            | Database["public"]["Enums"]["message_sender_type"]
            | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          openai_message_id?: string | null
          sender_id?: string | null
          sender_type?:
            | Database["public"]["Enums"]["message_sender_type"]
            | null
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
          banner_url: string | null
          brand_color: string | null
          business_overview: string | null
          chat_background: string | null
          contact_info: Json | null
          created_at: string | null
          display_hubflo_branding: boolean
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
        }
        Insert: {
          banner_url?: string | null
          brand_color?: string | null
          business_overview?: string | null
          chat_background?: string | null
          contact_info?: Json | null
          created_at?: string | null
          display_hubflo_branding?: boolean
          general_instructions?: string | null
          general_restrictions?: string | null
          id?: string
          is_super_admin?: boolean | null
          legal_disclaimer?: string | null
          logo_url?: string | null
          name: string
          response_length?: string | null
          response_length_description?: string | null
          services_overview?: string | null
          tone_of_voice?: string | null
          tone_of_voice_description?: string | null
          updated_at?: string | null
          website?: string | null
          website_content?: string | null
        }
        Update: {
          banner_url?: string | null
          brand_color?: string | null
          business_overview?: string | null
          chat_background?: string | null
          contact_info?: Json | null
          created_at?: string | null
          display_hubflo_branding?: boolean
          general_instructions?: string | null
          general_restrictions?: string | null
          id?: string
          is_super_admin?: boolean | null
          legal_disclaimer?: string | null
          logo_url?: string | null
          name?: string
          response_length?: string | null
          response_length_description?: string | null
          services_overview?: string | null
          tone_of_voice?: string | null
          tone_of_voice_description?: string | null
          updated_at?: string | null
          website?: string | null
          website_content?: string | null
        }
        Relationships: []
      }
      personas: {
        Row: {
          avatar_image_url: string | null
          avatar_name: string | null
          catch_phrase: string | null
          client_facing_description: string | null
          created_at: string
          created_by: string | null
          id: string
          internal_description: string | null
          organization_id: string | null
          type: string | null
          updated_at: string
        }
        Insert: {
          avatar_image_url?: string | null
          avatar_name?: string | null
          catch_phrase?: string | null
          client_facing_description?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          internal_description?: string | null
          organization_id?: string | null
          type?: string | null
          updated_at?: string
        }
        Update: {
          avatar_image_url?: string | null
          avatar_name?: string | null
          catch_phrase?: string | null
          client_facing_description?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          internal_description?: string | null
          organization_id?: string | null
          type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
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
      vector_store_mappings: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          updated_at: string | null
          vector_store_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          updated_at?: string | null
          vector_store_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          updated_at?: string | null
          vector_store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vector_store_mappings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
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
          chat_background: string | null
          contact_info: Json | null
          created_at: string | null
          display_hubflo_branding: boolean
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
          ai_file_id: string | null
          ai_processed: boolean | null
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
      match_documents: {
        Args: {
          query_embedding: string
          match_threshold?: number
          match_count?: number
          organization_filter?: string
        }
        Returns: {
          id: string
          content: string
          document_type: string
          source: string
          organization_id: string
          similarity: number
        }[]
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
    Enums: {
      message_sender_type: ["ai", "user", "agent_chat_user"],
    },
  },
} as const
