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
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_anonymous?: boolean | null
          metadata?: Json | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_anonymous?: boolean | null
          metadata?: Json | null
          name?: string | null
          updated_at?: string | null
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
          avatar_url: string | null
          business_overview: string | null
          category: string | null
          contact_info: Json | null
          conversation_starters: string[] | null
          created_at: string
          created_by: string
          description: string | null
          greeting: string | null
          id: string
          important_instructions: string | null
          instructions: string | null
          is_active: boolean | null
          is_template: boolean | null
          notification_email: string | null
          organization_id: string
          public_id: string | null
          services_overview: string | null
          thank_you_message: string | null
          title: string
          updated_at: string
          welcome_message: string | null
        }
        Insert: {
          agent_name?: string | null
          avatar_url?: string | null
          business_overview?: string | null
          category?: string | null
          contact_info?: Json | null
          conversation_starters?: string[] | null
          created_at?: string
          created_by: string
          description?: string | null
          greeting?: string | null
          id?: string
          important_instructions?: string | null
          instructions?: string | null
          is_active?: boolean | null
          is_template?: boolean | null
          notification_email?: string | null
          organization_id: string
          public_id?: string | null
          services_overview?: string | null
          thank_you_message?: string | null
          title: string
          updated_at?: string
          welcome_message?: string | null
        }
        Update: {
          agent_name?: string | null
          avatar_url?: string | null
          business_overview?: string | null
          category?: string | null
          contact_info?: Json | null
          conversation_starters?: string[] | null
          created_at?: string
          created_by?: string
          description?: string | null
          greeting?: string | null
          id?: string
          important_instructions?: string | null
          instructions?: string | null
          is_active?: boolean | null
          is_template?: boolean | null
          notification_email?: string | null
          organization_id?: string
          public_id?: string | null
          services_overview?: string | null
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
          updated_at: string
          user_id: string | null
        }
        Insert: {
          agent_chat_user_id?: string | null
          agent_id: string
          created_at?: string
          id?: string
          state?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          agent_chat_user_id?: string | null
          agent_id?: string
          created_at?: string
          id?: string
          state?: string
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
          id: string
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
          id?: string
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
          id?: string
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
        }
        Insert: {
          banner_url?: string | null
          brand_color?: string | null
          business_overview?: string | null
          contact_info?: Json | null
          created_at?: string | null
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
          contact_info?: Json | null
          created_at?: string | null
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_organization: {
        Args: {
          org_name: string
          user_id: string
        }
        Returns: undefined
      }
      get_organization_by_id: {
        Args: {
          org_id: string
        }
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
        Args: {
          org_id: string
        }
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
        Args: {
          org_id: string
        }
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
        Args: {
          org_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof PublicSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never
