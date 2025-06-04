export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      agent_chat_history: {
        Row: {
          agent_id: string;
          id: string;
          last_message_at: string | null;
          message_count: number | null;
          session_id: string;
          started_at: string | null;
          user_id: string | null;
        };
        Insert: {
          agent_id: string;
          id?: string;
          last_message_at?: string | null;
          message_count?: number | null;
          session_id: string;
          started_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          agent_id?: string;
          id?: string;
          last_message_at?: string | null;
          message_count?: number | null;
          session_id?: string;
          started_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "agent_chat_history_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_agent_chat";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_chat_users: {
        Row: {
          created_at: string | null;
          created_by_email: string | null;
          email: string | null;
          id: string;
          is_anonymous: boolean | null;
          metadata: Json | null;
          name: string | null;
          organization_id: string | null;
          phone: string | null;
          pre_session_fields: Json | null;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          created_by_email?: string | null;
          email?: string | null;
          id?: string;
          is_anonymous?: boolean | null;
          metadata?: Json | null;
          name?: string | null;
          organization_id?: string | null;
          phone?: string | null;
          pre_session_fields?: Json | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          created_by_email?: string | null;
          email?: string | null;
          id?: string;
          is_anonymous?: boolean | null;
          metadata?: Json | null;
          name?: string | null;
          organization_id?: string | null;
          phone?: string | null;
          pre_session_fields?: Json | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "agent_chat_users_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      agent_usage_stats: {
        Row: {
          agent_id: string;
          conversations_count: number | null;
          date: string;
          id: string;
          messages_count: number | null;
          tokens_used: number | null;
        };
        Insert: {
          agent_id: string;
          conversations_count?: number | null;
          date: string;
          id?: string;
          messages_count?: number | null;
          tokens_used?: number | null;
        };
        Update: {
          agent_id?: string;
          conversations_count?: number | null;
          date?: string;
          id?: string;
          messages_count?: number | null;
          tokens_used?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "agent_usage_stats_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_agent_usage";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      agents: {
        Row: {
          agent_name: string | null;
          ai_creation_prompt: string | null;
          ai_temperature: number | null;
          allow_file_search: Json | null;
          allow_web_search: Json | null;
          avatar_url: string | null;
          banner: string | null;
          category: string | null;
          contact_info: Json | null;
          conversation_starters: string[] | null;
          created_at: string;
          created_by: string;
          description: string | null;
          fts: unknown | null;
          goal: string | null;
          hidden_template_instructions: string | null;
          id: string;
          industry_id: string | null;
          instructions: string | null;
          is_active: boolean | null;
          is_public: boolean | null;
          is_template: boolean | null;
          notification_email: string | null;
          notification_webhook_url: string | null;
          organization_id: string;
          persona_id: string | null;
          public_id: string | null;
          restrictions: string | null;
          skills_scheduling: Json | null;
          splash_page_subtitle: string | null;
          splash_page_title: string | null;
          start_button_text: string | null;
          template_source_id: string | null;
          thank_you_message: string | null;
          title: string;
          updated_at: string;
          welcome_message: string | null;
        };
        Insert: {
          agent_name?: string | null;
          ai_creation_prompt?: string | null;
          ai_temperature?: number | null;
          allow_file_search?: Json | null;
          allow_web_search?: Json | null;
          avatar_url?: string | null;
          banner?: string | null;
          category?: string | null;
          contact_info?: Json | null;
          conversation_starters?: string[] | null;
          created_at?: string;
          created_by: string;
          description?: string | null;
          fts?: unknown | null;
          goal?: string | null;
          hidden_template_instructions?: string | null;
          id?: string;
          industry_id?: string | null;
          instructions?: string | null;
          is_active?: boolean | null;
          is_public?: boolean | null;
          is_template?: boolean | null;
          notification_email?: string | null;
          notification_webhook_url?: string | null;
          organization_id: string;
          persona_id?: string | null;
          public_id?: string | null;
          restrictions?: string | null;
          skills_scheduling?: Json | null;
          splash_page_subtitle?: string | null;
          splash_page_title?: string | null;
          start_button_text?: string | null;
          template_source_id?: string | null;
          thank_you_message?: string | null;
          title: string;
          updated_at?: string;
          welcome_message?: string | null;
        };
        Update: {
          agent_name?: string | null;
          ai_creation_prompt?: string | null;
          ai_temperature?: number | null;
          allow_file_search?: Json | null;
          allow_web_search?: Json | null;
          avatar_url?: string | null;
          banner?: string | null;
          category?: string | null;
          contact_info?: Json | null;
          conversation_starters?: string[] | null;
          created_at?: string;
          created_by?: string;
          description?: string | null;
          fts?: unknown | null;
          goal?: string | null;
          hidden_template_instructions?: string | null;
          id?: string;
          industry_id?: string | null;
          instructions?: string | null;
          is_active?: boolean | null;
          is_public?: boolean | null;
          is_template?: boolean | null;
          notification_email?: string | null;
          notification_webhook_url?: string | null;
          organization_id?: string;
          persona_id?: string | null;
          public_id?: string | null;
          restrictions?: string | null;
          skills_scheduling?: Json | null;
          splash_page_subtitle?: string | null;
          splash_page_title?: string | null;
          start_button_text?: string | null;
          template_source_id?: string | null;
          thank_you_message?: string | null;
          title?: string;
          updated_at?: string;
          welcome_message?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "agents_industry_id_fkey";
            columns: ["industry_id"];
            isOneToOne: false;
            referencedRelation: "industries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agents_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "agents_template_source_id_fkey";
            columns: ["template_source_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_agent_persona";
            columns: ["persona_id"];
            isOneToOne: false;
            referencedRelation: "personas";
            referencedColumns: ["id"];
          },
        ];
      };
      behaviors: {
        Row: {
          agent_id: string;
          comment: string | null;
          created_at: string | null;
          description: string;
          id: string;
          is_active: boolean | null;
          organization_id: string;
          title: string;
          updated_at: string | null;
        };
        Insert: {
          agent_id: string;
          comment?: string | null;
          created_at?: string | null;
          description: string;
          id?: string;
          is_active?: boolean | null;
          organization_id: string;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          agent_id?: string;
          comment?: string | null;
          created_at?: string | null;
          description?: string;
          id?: string;
          is_active?: boolean | null;
          organization_id?: string;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "rules_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rules_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      conversation_discovered_values: {
        Row: {
          conversation_id: string;
          created_at: string | null;
          id: string;
          key_name: string;
          updated_at: string | null;
          value: string;
        };
        Insert: {
          conversation_id: string;
          created_at?: string | null;
          id?: string;
          key_name: string;
          updated_at?: string | null;
          value: string;
        };
        Update: {
          conversation_id?: string;
          created_at?: string | null;
          id?: string;
          key_name?: string;
          updated_at?: string | null;
          value?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_discovered_values_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      conversation_field_values: {
        Row: {
          conversation_id: string | null;
          created_at: string | null;
          field_id: string | null;
          id: string;
          updated_at: string | null;
          value: string | null;
        };
        Insert: {
          conversation_id?: string | null;
          created_at?: string | null;
          field_id?: string | null;
          id?: string;
          updated_at?: string | null;
          value?: string | null;
        };
        Update: {
          conversation_id?: string | null;
          created_at?: string | null;
          field_id?: string | null;
          id?: string;
          updated_at?: string | null;
          value?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_field_values_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_field_values_field_id_fkey";
            columns: ["field_id"];
            isOneToOne: false;
            referencedRelation: "form_fields";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          agent_chat_user_id: string | null;
          agent_id: string;
          created_at: string;
          estimated_time_saved: number | null;
          event_scheduled: boolean | null;
          extracted_fields_status: string | null;
          extracted_information_status: string | null;
          id: string;
          intent: string | null;
          next_step: string | null;
          priority: string | null;
          sentiment: string | null;
          state: string;
          status: string | null;
          summary: string | null;
          tags: string[] | null;
          updated_at: string;
          user_id: string | null;
          user_type: string | null;
        };
        Insert: {
          agent_chat_user_id?: string | null;
          agent_id: string;
          created_at?: string;
          estimated_time_saved?: number | null;
          event_scheduled?: boolean | null;
          extracted_fields_status?: string | null;
          extracted_information_status?: string | null;
          id?: string;
          intent?: string | null;
          next_step?: string | null;
          priority?: string | null;
          sentiment?: string | null;
          state?: string;
          status?: string | null;
          summary?: string | null;
          tags?: string[] | null;
          updated_at?: string;
          user_id?: string | null;
          user_type?: string | null;
        };
        Update: {
          agent_chat_user_id?: string | null;
          agent_id?: string;
          created_at?: string;
          estimated_time_saved?: number | null;
          event_scheduled?: boolean | null;
          extracted_fields_status?: string | null;
          extracted_information_status?: string | null;
          id?: string;
          intent?: string | null;
          next_step?: string | null;
          priority?: string | null;
          sentiment?: string | null;
          state?: string;
          status?: string | null;
          summary?: string | null;
          tags?: string[] | null;
          updated_at?: string;
          user_id?: string | null;
          user_type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_agent_chat_user_id_fkey";
            columns: ["agent_chat_user_id"];
            isOneToOne: false;
            referencedRelation: "agent_chat_users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      embeddings: {
        Row: {
          content: string;
          document_type: string | null;
          embedding: string | null;
          id: string;
          source: string | null;
        };
        Insert: {
          content: string;
          document_type?: string | null;
          embedding?: string | null;
          id?: string;
          source?: string | null;
        };
        Update: {
          content?: string;
          document_type?: string | null;
          embedding?: string | null;
          id?: string;
          source?: string | null;
        };
        Relationships: [];
      };
      form_fields: {
        Row: {
          agent_id: string | null;
          answer_type: string;
          created_at: string | null;
          field_type: string;
          id: string;
          instructions: string | null;
          is_required: boolean | null;
          options: string[] | null;
          position: number | null;
          title: string;
          updated_at: string | null;
        };
        Insert: {
          agent_id?: string | null;
          answer_type?: string;
          created_at?: string | null;
          field_type?: string;
          id?: string;
          instructions?: string | null;
          is_required?: boolean | null;
          options?: string[] | null;
          position?: number | null;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          agent_id?: string | null;
          answer_type?: string;
          created_at?: string | null;
          field_type?: string;
          id?: string;
          instructions?: string | null;
          is_required?: boolean | null;
          options?: string[] | null;
          position?: number | null;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "form_fields_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      industries: {
        Row: {
          created_at: string | null;
          description: string | null;
          emoji: string | null;
          id: string;
          name: string;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          description?: string | null;
          emoji?: string | null;
          id?: string;
          name: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          emoji?: string | null;
          id?: string;
          name?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      knowledge_items: {
        Row: {
          agent_id: string | null;
          ai_file_id: string | null;
          ai_processed: boolean | null;
          ai_processing_error: string | null;
          content: string | null;
          crawl_id: string | null;
          crawl_status: string | null;
          created_at: string | null;
          created_by: string | null;
          description: string | null;
          file_name: string | null;
          file_path: string | null;
          file_size: number | null;
          file_type: string | null;
          id: string;
          is_active: boolean | null;
          organization_id: string;
          title: string;
          type: string;
          updated_at: string | null;
          url: string | null;
          vector_store_id: string | null;
          vector_store_status: string | null;
        };
        Insert: {
          agent_id?: string | null;
          ai_file_id?: string | null;
          ai_processed?: boolean | null;
          ai_processing_error?: string | null;
          content?: string | null;
          crawl_id?: string | null;
          crawl_status?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          file_name?: string | null;
          file_path?: string | null;
          file_size?: number | null;
          file_type?: string | null;
          id?: string;
          is_active?: boolean | null;
          organization_id: string;
          title: string;
          type: string;
          updated_at?: string | null;
          url?: string | null;
          vector_store_id?: string | null;
          vector_store_status?: string | null;
        };
        Update: {
          agent_id?: string | null;
          ai_file_id?: string | null;
          ai_processed?: boolean | null;
          ai_processing_error?: string | null;
          content?: string | null;
          crawl_id?: string | null;
          crawl_status?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          file_name?: string | null;
          file_path?: string | null;
          file_size?: number | null;
          file_type?: string | null;
          id?: string;
          is_active?: boolean | null;
          organization_id?: string;
          title?: string;
          type?: string;
          updated_at?: string | null;
          url?: string | null;
          vector_store_id?: string | null;
          vector_store_status?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "knowledge_items_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "knowledge_items_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          content: string;
          conversation_id: string;
          created_at: string;
          id: string;
          metadata: Json | null;
          openai_message_id: string | null;
          sender_id: string | null;
          sender_type:
            | Database["public"]["Enums"]["message_sender_type"]
            | null;
        };
        Insert: {
          content: string;
          conversation_id: string;
          created_at?: string;
          id?: string;
          metadata?: Json | null;
          openai_message_id?: string | null;
          sender_id?: string | null;
          sender_type?:
            | Database["public"]["Enums"]["message_sender_type"]
            | null;
        };
        Update: {
          content?: string;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          metadata?: Json | null;
          openai_message_id?: string | null;
          sender_id?: string | null;
          sender_type?:
            | Database["public"]["Enums"]["message_sender_type"]
            | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          active_agents_count: number | null;
          banner_url: string | null;
          brand_color: string | null;
          business_overview: string | null;
          chat_background: string | null;
          company_size: string | null;
          contact_info: Json | null;
          conversations_reset_date: string | null;
          conversations_this_month: number | null;
          country: string | null;
          created_at: string | null;
          current_period_end: string | null;
          display_hubflo_branding: boolean | null;
          files_count: number | null;
          general_instructions: string | null;
          general_restrictions: string | null;
          id: string;
          industry_id: string | null;
          is_super_admin: boolean | null;
          knowledge_items_count: number | null;
          legal_disclaimer: string | null;
          logo_url: string | null;
          name: string;
          onboarding_meta: Json | null;
          onboarding_profile: Json | null;
          plan_id: string | null;
          referral_source: string | null;
          response_length: string | null;
          response_length_description: string | null;
          services_overview: string | null;
          storage_usage_mb: number | null;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          subscription_status: string | null;
          tone_of_voice: string | null;
          tone_of_voice_description: string | null;
          updated_at: string | null;
          website: string | null;
          website_content: string | null;
        };
        Insert: {
          active_agents_count?: number | null;
          banner_url?: string | null;
          brand_color?: string | null;
          business_overview?: string | null;
          chat_background?: string | null;
          company_size?: string | null;
          contact_info?: Json | null;
          conversations_reset_date?: string | null;
          conversations_this_month?: number | null;
          country?: string | null;
          created_at?: string | null;
          current_period_end?: string | null;
          display_hubflo_branding?: boolean | null;
          files_count?: number | null;
          general_instructions?: string | null;
          general_restrictions?: string | null;
          id?: string;
          industry_id?: string | null;
          is_super_admin?: boolean | null;
          knowledge_items_count?: number | null;
          legal_disclaimer?: string | null;
          logo_url?: string | null;
          name: string;
          onboarding_meta?: Json | null;
          onboarding_profile?: Json | null;
          plan_id?: string | null;
          referral_source?: string | null;
          response_length?: string | null;
          response_length_description?: string | null;
          services_overview?: string | null;
          storage_usage_mb?: number | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          subscription_status?: string | null;
          tone_of_voice?: string | null;
          tone_of_voice_description?: string | null;
          updated_at?: string | null;
          website?: string | null;
          website_content?: string | null;
        };
        Update: {
          active_agents_count?: number | null;
          banner_url?: string | null;
          brand_color?: string | null;
          business_overview?: string | null;
          chat_background?: string | null;
          company_size?: string | null;
          contact_info?: Json | null;
          conversations_reset_date?: string | null;
          conversations_this_month?: number | null;
          country?: string | null;
          created_at?: string | null;
          current_period_end?: string | null;
          display_hubflo_branding?: boolean | null;
          files_count?: number | null;
          general_instructions?: string | null;
          general_restrictions?: string | null;
          id?: string;
          industry_id?: string | null;
          is_super_admin?: boolean | null;
          knowledge_items_count?: number | null;
          legal_disclaimer?: string | null;
          logo_url?: string | null;
          name?: string;
          onboarding_meta?: Json | null;
          onboarding_profile?: Json | null;
          plan_id?: string | null;
          referral_source?: string | null;
          response_length?: string | null;
          response_length_description?: string | null;
          services_overview?: string | null;
          storage_usage_mb?: number | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          subscription_status?: string | null;
          tone_of_voice?: string | null;
          tone_of_voice_description?: string | null;
          updated_at?: string | null;
          website?: string | null;
          website_content?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "organizations_industry_id_fkey";
            columns: ["industry_id"];
            isOneToOne: false;
            referencedRelation: "industries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organizations_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["id"];
          },
        ];
      };
      personas: {
        Row: {
          avatar_image_url: string | null;
          avatar_name: string | null;
          catch_phrase: string | null;
          client_facing_description: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          internal_description: string | null;
          organization_id: string | null;
          type: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_image_url?: string | null;
          avatar_name?: string | null;
          catch_phrase?: string | null;
          client_facing_description?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          internal_description?: string | null;
          organization_id?: string | null;
          type?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_image_url?: string | null;
          avatar_name?: string | null;
          catch_phrase?: string | null;
          client_facing_description?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          internal_description?: string | null;
          organization_id?: string | null;
          type?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "personas_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      plan_features: {
        Row: {
          can_collect_files: boolean | null;
          can_collect_phone: boolean | null;
          can_custom_domain: boolean | null;
          can_human_escalation: boolean | null;
          can_multi_language: boolean | null;
          can_remove_powered_by: boolean | null;
          can_web_search: boolean | null;
          created_at: string;
          has_custom_onboarding: boolean | null;
          id: string;
          max_active_agents: number | null;
          max_conversations_per_month: number | null;
          max_files: number | null;
          max_knowledge_items: number | null;
          max_storage_mb: number | null;
          plan_id: string;
          updated_at: string;
        };
        Insert: {
          can_collect_files?: boolean | null;
          can_collect_phone?: boolean | null;
          can_custom_domain?: boolean | null;
          can_human_escalation?: boolean | null;
          can_multi_language?: boolean | null;
          can_remove_powered_by?: boolean | null;
          can_web_search?: boolean | null;
          created_at?: string;
          has_custom_onboarding?: boolean | null;
          id?: string;
          max_active_agents?: number | null;
          max_conversations_per_month?: number | null;
          max_files?: number | null;
          max_knowledge_items?: number | null;
          max_storage_mb?: number | null;
          plan_id: string;
          updated_at?: string;
        };
        Update: {
          can_collect_files?: boolean | null;
          can_collect_phone?: boolean | null;
          can_custom_domain?: boolean | null;
          can_human_escalation?: boolean | null;
          can_multi_language?: boolean | null;
          can_remove_powered_by?: boolean | null;
          can_web_search?: boolean | null;
          created_at?: string;
          has_custom_onboarding?: boolean | null;
          id?: string;
          max_active_agents?: number | null;
          max_conversations_per_month?: number | null;
          max_files?: number | null;
          max_knowledge_items?: number | null;
          max_storage_mb?: number | null;
          plan_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plan_features_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["id"];
          },
        ];
      };
      plans: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean | null;
          monthly_price: number;
          name: string;
          stripe_price_id: string;
          stripe_product_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean | null;
          monthly_price: number;
          name: string;
          stripe_price_id: string;
          stripe_product_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean | null;
          monthly_price?: number;
          name?: string;
          stripe_price_id?: string;
          stripe_product_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_image: string | null;
          avatar_url: string | null;
          created_at: string | null;
          email: string | null;
          first_name: string | null;
          full_name: string | null;
          id: string;
          last_name: string | null;
          organization_id: string | null;
          updated_at: string | null;
        };
        Insert: {
          avatar_image?: string | null;
          avatar_url?: string | null;
          created_at?: string | null;
          email?: string | null;
          first_name?: string | null;
          full_name?: string | null;
          id: string;
          last_name?: string | null;
          organization_id?: string | null;
          updated_at?: string | null;
        };
        Update: {
          avatar_image?: string | null;
          avatar_url?: string | null;
          created_at?: string | null;
          email?: string | null;
          first_name?: string | null;
          full_name?: string | null;
          id?: string;
          last_name?: string | null;
          organization_id?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      system_prompts: {
        Row: {
          content: string;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean | null;
          key: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          content: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean | null;
          key: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean | null;
          key?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      template_behaviors: {
        Row: {
          category: string | null;
          comment: string | null;
          created_at: string | null;
          description: string;
          emoji: string | null;
          id: string;
          is_active: boolean | null;
          title: string;
          updated_at: string | null;
        };
        Insert: {
          category?: string | null;
          comment?: string | null;
          created_at?: string | null;
          description: string;
          emoji?: string | null;
          id?: string;
          is_active?: boolean | null;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          category?: string | null;
          comment?: string | null;
          created_at?: string | null;
          description?: string;
          emoji?: string | null;
          id?: string;
          is_active?: boolean | null;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      vector_store_mappings: {
        Row: {
          agent_id: string | null;
          created_at: string | null;
          id: string;
          organization_id: string;
          updated_at: string | null;
          vector_store_id: string;
        };
        Insert: {
          agent_id?: string | null;
          created_at?: string | null;
          id?: string;
          organization_id: string;
          updated_at?: string | null;
          vector_store_id: string;
        };
        Update: {
          agent_id?: string | null;
          created_at?: string | null;
          id?: string;
          organization_id?: string;
          updated_at?: string | null;
          vector_store_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vector_store_mappings_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vector_store_mappings_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      wrappers_fdw_stats: {
        Row: {
          bytes_in: number | null;
          bytes_out: number | null;
          create_times: number | null;
          created_at: string;
          fdw_name: string;
          metadata: Json | null;
          rows_in: number | null;
          rows_out: number | null;
          updated_at: string;
        };
        Insert: {
          bytes_in?: number | null;
          bytes_out?: number | null;
          create_times?: number | null;
          created_at?: string;
          fdw_name: string;
          metadata?: Json | null;
          rows_in?: number | null;
          rows_out?: number | null;
          updated_at?: string;
        };
        Update: {
          bytes_in?: number | null;
          bytes_out?: number | null;
          create_times?: number | null;
          created_at?: string;
          fdw_name?: string;
          metadata?: Json | null;
          rows_in?: number | null;
          rows_out?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      airtable_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      airtable_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      airtable_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      auth0_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      auth0_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      auth0_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      big_query_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      big_query_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      big_query_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      click_house_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      click_house_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      click_house_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      cognito_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      cognito_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      cognito_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      create_organization: {
        Args: { org_name: string; user_id: string };
        Returns: undefined;
      };
      firebase_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      firebase_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      firebase_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      get_conversation_discovered_values: {
        Args: { conv_id: string };
        Returns: {
          id: string;
          conversation_id: string;
          key_name: string;
          value: string;
          created_at: string;
          updated_at: string;
        }[];
      };
      get_discovered_values: {
        Args: { conv_id: string };
        Returns: {
          id: string;
          conversation_id: string;
          key_name: string;
          value: string;
          created_at: string;
          updated_at: string;
        }[];
      };
      get_organization_by_id: {
        Args: { org_id: string };
        Returns: {
          active_agents_count: number | null;
          banner_url: string | null;
          brand_color: string | null;
          business_overview: string | null;
          chat_background: string | null;
          company_size: string | null;
          contact_info: Json | null;
          conversations_reset_date: string | null;
          conversations_this_month: number | null;
          country: string | null;
          created_at: string | null;
          current_period_end: string | null;
          display_hubflo_branding: boolean | null;
          files_count: number | null;
          general_instructions: string | null;
          general_restrictions: string | null;
          id: string;
          industry_id: string | null;
          is_super_admin: boolean | null;
          knowledge_items_count: number | null;
          legal_disclaimer: string | null;
          logo_url: string | null;
          name: string;
          onboarding_meta: Json | null;
          onboarding_profile: Json | null;
          plan_id: string | null;
          referral_source: string | null;
          response_length: string | null;
          response_length_description: string | null;
          services_overview: string | null;
          storage_usage_mb: number | null;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          subscription_status: string | null;
          tone_of_voice: string | null;
          tone_of_voice_description: string | null;
          updated_at: string | null;
          website: string | null;
          website_content: string | null;
        }[];
      };
      get_public_knowledge: {
        Args: { org_id: string };
        Returns: {
          agent_id: string | null;
          ai_file_id: string | null;
          ai_processed: boolean | null;
          ai_processing_error: string | null;
          content: string | null;
          crawl_id: string | null;
          crawl_status: string | null;
          created_at: string | null;
          created_by: string | null;
          description: string | null;
          file_name: string | null;
          file_path: string | null;
          file_size: number | null;
          file_type: string | null;
          id: string;
          is_active: boolean | null;
          organization_id: string;
          title: string;
          type: string;
          updated_at: string | null;
          url: string | null;
          vector_store_id: string | null;
          vector_store_status: string | null;
        }[];
      };
      get_public_rules: {
        Args: { org_id: string };
        Returns: {
          agent_id: string;
          comment: string | null;
          created_at: string | null;
          description: string;
          id: string;
          is_active: boolean | null;
          organization_id: string;
          title: string;
          updated_at: string | null;
        }[];
      };
      hello_world_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      hello_world_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      hello_world_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      increment_org_usage: {
        Args: { org_id: string; inc_files: number; inc_storage: number };
        Returns: undefined;
      };
      increment_organization_counter: {
        Args: { org_id: string; counter_name: string; increment_by: number };
        Returns: undefined;
      };
      is_super_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      logflare_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      logflare_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      logflare_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      match_documents: {
        Args: {
          query_embedding: string;
          match_threshold?: number;
          match_count?: number;
          organization_filter?: string;
        };
        Returns: {
          id: string;
          content: string;
          document_type: string;
          source: string;
          organization_id: string;
          similarity: number;
        }[];
      };
      mssql_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      mssql_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      mssql_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      redis_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      redis_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      redis_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      reset_monthly_conversations: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      s3_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      s3_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      s3_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      stripe_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      stripe_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      stripe_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
      user_belongs_to_organization: {
        Args: { org_id: string };
        Returns: boolean;
      };
      wasm_fdw_handler: {
        Args: Record<PropertyKey, never>;
        Returns: unknown;
      };
      wasm_fdw_meta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
          version: string;
          author: string;
          website: string;
        }[];
      };
      wasm_fdw_validator: {
        Args: { options: string[]; catalog: unknown };
        Returns: undefined;
      };
    };
    Enums: {
      message_sender_type: "ai" | "user" | "agent_chat_user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  storage: {
    Tables: {
      buckets: {
        Row: {
          allowed_mime_types: string[] | null;
          avif_autodetection: boolean | null;
          created_at: string | null;
          file_size_limit: number | null;
          id: string;
          name: string;
          owner: string | null;
          owner_id: string | null;
          public: boolean | null;
          updated_at: string | null;
        };
        Insert: {
          allowed_mime_types?: string[] | null;
          avif_autodetection?: boolean | null;
          created_at?: string | null;
          file_size_limit?: number | null;
          id: string;
          name: string;
          owner?: string | null;
          owner_id?: string | null;
          public?: boolean | null;
          updated_at?: string | null;
        };
        Update: {
          allowed_mime_types?: string[] | null;
          avif_autodetection?: boolean | null;
          created_at?: string | null;
          file_size_limit?: number | null;
          id?: string;
          name?: string;
          owner?: string | null;
          owner_id?: string | null;
          public?: boolean | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      migrations: {
        Row: {
          executed_at: string | null;
          hash: string;
          id: number;
          name: string;
        };
        Insert: {
          executed_at?: string | null;
          hash: string;
          id: number;
          name: string;
        };
        Update: {
          executed_at?: string | null;
          hash?: string;
          id?: number;
          name?: string;
        };
        Relationships: [];
      };
      objects: {
        Row: {
          bucket_id: string | null;
          created_at: string | null;
          id: string;
          last_accessed_at: string | null;
          level: number | null;
          metadata: Json | null;
          name: string | null;
          owner: string | null;
          owner_id: string | null;
          path_tokens: string[] | null;
          updated_at: string | null;
          user_metadata: Json | null;
          version: string | null;
        };
        Insert: {
          bucket_id?: string | null;
          created_at?: string | null;
          id?: string;
          last_accessed_at?: string | null;
          level?: number | null;
          metadata?: Json | null;
          name?: string | null;
          owner?: string | null;
          owner_id?: string | null;
          path_tokens?: string[] | null;
          updated_at?: string | null;
          user_metadata?: Json | null;
          version?: string | null;
        };
        Update: {
          bucket_id?: string | null;
          created_at?: string | null;
          id?: string;
          last_accessed_at?: string | null;
          level?: number | null;
          metadata?: Json | null;
          name?: string | null;
          owner?: string | null;
          owner_id?: string | null;
          path_tokens?: string[] | null;
          updated_at?: string | null;
          user_metadata?: Json | null;
          version?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "objects_bucketId_fkey";
            columns: ["bucket_id"];
            isOneToOne: false;
            referencedRelation: "buckets";
            referencedColumns: ["id"];
          },
        ];
      };
      prefixes: {
        Row: {
          bucket_id: string;
          created_at: string | null;
          level: number;
          name: string;
          updated_at: string | null;
        };
        Insert: {
          bucket_id: string;
          created_at?: string | null;
          level?: number;
          name: string;
          updated_at?: string | null;
        };
        Update: {
          bucket_id?: string;
          created_at?: string | null;
          level?: number;
          name?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "prefixes_bucketId_fkey";
            columns: ["bucket_id"];
            isOneToOne: false;
            referencedRelation: "buckets";
            referencedColumns: ["id"];
          },
        ];
      };
      s3_multipart_uploads: {
        Row: {
          bucket_id: string;
          created_at: string;
          id: string;
          in_progress_size: number;
          key: string;
          owner_id: string | null;
          upload_signature: string;
          user_metadata: Json | null;
          version: string;
        };
        Insert: {
          bucket_id: string;
          created_at?: string;
          id: string;
          in_progress_size?: number;
          key: string;
          owner_id?: string | null;
          upload_signature: string;
          user_metadata?: Json | null;
          version: string;
        };
        Update: {
          bucket_id?: string;
          created_at?: string;
          id?: string;
          in_progress_size?: number;
          key?: string;
          owner_id?: string | null;
          upload_signature?: string;
          user_metadata?: Json | null;
          version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "s3_multipart_uploads_bucket_id_fkey";
            columns: ["bucket_id"];
            isOneToOne: false;
            referencedRelation: "buckets";
            referencedColumns: ["id"];
          },
        ];
      };
      s3_multipart_uploads_parts: {
        Row: {
          bucket_id: string;
          created_at: string;
          etag: string;
          id: string;
          key: string;
          owner_id: string | null;
          part_number: number;
          size: number;
          upload_id: string;
          version: string;
        };
        Insert: {
          bucket_id: string;
          created_at?: string;
          etag: string;
          id?: string;
          key: string;
          owner_id?: string | null;
          part_number: number;
          size?: number;
          upload_id: string;
          version: string;
        };
        Update: {
          bucket_id?: string;
          created_at?: string;
          etag?: string;
          id?: string;
          key?: string;
          owner_id?: string | null;
          part_number?: number;
          size?: number;
          upload_id?: string;
          version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "s3_multipart_uploads_parts_bucket_id_fkey";
            columns: ["bucket_id"];
            isOneToOne: false;
            referencedRelation: "buckets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "s3_multipart_uploads_parts_upload_id_fkey";
            columns: ["upload_id"];
            isOneToOne: false;
            referencedRelation: "s3_multipart_uploads";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_prefixes: {
        Args: { _bucket_id: string; _name: string };
        Returns: undefined;
      };
      can_insert_object: {
        Args: { bucketid: string; name: string; owner: string; metadata: Json };
        Returns: undefined;
      };
      delete_prefix: {
        Args: { _bucket_id: string; _name: string };
        Returns: boolean;
      };
      extension: {
        Args: { name: string };
        Returns: string;
      };
      filename: {
        Args: { name: string };
        Returns: string;
      };
      foldername: {
        Args: { name: string };
        Returns: string[];
      };
      get_level: {
        Args: { name: string };
        Returns: number;
      };
      get_prefix: {
        Args: { name: string };
        Returns: string;
      };
      get_prefixes: {
        Args: { name: string };
        Returns: string[];
      };
      get_size_by_bucket: {
        Args: Record<PropertyKey, never>;
        Returns: {
          size: number;
          bucket_id: string;
        }[];
      };
      list_multipart_uploads_with_delimiter: {
        Args: {
          bucket_id: string;
          prefix_param: string;
          delimiter_param: string;
          max_keys?: number;
          next_key_token?: string;
          next_upload_token?: string;
        };
        Returns: {
          key: string;
          id: string;
          created_at: string;
        }[];
      };
      list_objects_with_delimiter: {
        Args: {
          bucket_id: string;
          prefix_param: string;
          delimiter_param: string;
          max_keys?: number;
          start_after?: string;
          next_token?: string;
        };
        Returns: {
          name: string;
          id: string;
          metadata: Json;
          updated_at: string;
        }[];
      };
      operation: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      search: {
        Args: {
          prefix: string;
          bucketname: string;
          limits?: number;
          levels?: number;
          offsets?: number;
          search?: string;
          sortcolumn?: string;
          sortorder?: string;
        };
        Returns: {
          name: string;
          id: string;
          updated_at: string;
          created_at: string;
          last_accessed_at: string;
          metadata: Json;
        }[];
      };
      search_legacy_v1: {
        Args: {
          prefix: string;
          bucketname: string;
          limits?: number;
          levels?: number;
          offsets?: number;
          search?: string;
          sortcolumn?: string;
          sortorder?: string;
        };
        Returns: {
          name: string;
          id: string;
          updated_at: string;
          created_at: string;
          last_accessed_at: string;
          metadata: Json;
        }[];
      };
      search_v1_optimised: {
        Args: {
          prefix: string;
          bucketname: string;
          limits?: number;
          levels?: number;
          offsets?: number;
          search?: string;
          sortcolumn?: string;
          sortorder?: string;
        };
        Returns: {
          name: string;
          id: string;
          updated_at: string;
          created_at: string;
          last_accessed_at: string;
          metadata: Json;
        }[];
      };
      search_v2: {
        Args: {
          prefix: string;
          bucket_name: string;
          limits?: number;
          levels?: number;
          start_after?: string;
        };
        Returns: {
          key: string;
          name: string;
          id: string;
          updated_at: string;
          created_at: string;
          metadata: Json;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DefaultSchema = Database[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database;
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database;
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database;
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database;
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database;
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      message_sender_type: ["ai", "user", "agent_chat_user"],
    },
  },
  storage: {
    Enums: {},
  },
} as const;
