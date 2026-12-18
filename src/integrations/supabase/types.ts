export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      access_request_events: {
        Row: {
          actor_id: string | null
          admin_note: string
          approved_brand_role: string | null
          approved_product: string | null
          approved_role_id: string | null
          approved_workspace_id: string | null
          created_at: string
          event_type: string
          id: string
          new_status: string | null
          previous_status: string | null
          request_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          admin_note?: string
          approved_brand_role?: string | null
          approved_product?: string | null
          approved_role_id?: string | null
          approved_workspace_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          new_status?: string | null
          previous_status?: string | null
          request_id: string
        }
        Update: {
          actor_id?: string | null
          admin_note?: string
          approved_brand_role?: string | null
          approved_product?: string | null
          approved_role_id?: string | null
          approved_workspace_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          new_status?: string | null
          previous_status?: string | null
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_request_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "access_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      access_request_identity_cache: {
        Row: {
          created_at: string
          normalized_email: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          normalized_email: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          normalized_email?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      access_request_rate_limit_secret: {
        Row: {
          created_at: string
          id: boolean
          secret: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: boolean
          secret: string
        }
        Update: {
          created_at?: string
          id?: boolean
          secret?: string
        }
        Relationships: []
      }
      access_request_submission_attempts: {
        Row: {
          attempted_at: string
          email_fingerprint: string
          id: string
          ip_fingerprint: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          email_fingerprint: string
          id?: string
          ip_fingerprint?: string
        }
        Update: {
          attempted_at?: string
          email_fingerprint?: string
          id?: string
          ip_fingerprint?: string
        }
        Relationships: []
      }
      access_requests: {
        Row: {
          admin_note: string
          approved_brand_role: string | null
          approved_product: string | null
          approved_role_id: string | null
          approved_workspace_id: string | null
          company_name: string
          created_at: string
          email: string
          full_name: string
          id: string
          intended_use: string
          normalized_email: string
          operational_challenge: string | null
          other_challenge: string | null
          previous_status: string | null
          provisioned_at: string | null
          provisioned_user_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          submitter_ip_hash: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          approved_brand_role?: string | null
          approved_product?: string | null
          approved_role_id?: string | null
          approved_workspace_id?: string | null
          company_name?: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          intended_use: string
          normalized_email: string
          operational_challenge?: string | null
          other_challenge?: string | null
          previous_status?: string | null
          provisioned_at?: string | null
          provisioned_user_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          submitter_ip_hash?: string
        }
        Update: {
          admin_note?: string
          approved_brand_role?: string | null
          approved_product?: string | null
          approved_role_id?: string | null
          approved_workspace_id?: string | null
          company_name?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          intended_use?: string
          normalized_email?: string
          operational_challenge?: string | null
          other_challenge?: string | null
          previous_status?: string | null
          provisioned_at?: string | null
          provisioned_user_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          submitter_ip_hash?: string
        }
        Relationships: []
      }
      activity_events: {
        Row: {
          actor_id: string | null
          actor_role: string
          agency_id: string | null
          brand_workspace_id: string | null
          category: string
          client_id: string | null
          conversation_id: string | null
          correlation_id: string
          dedupe_key: string
          description: string
          entity_id: string
          entity_type: string
          event_type: string
          id: string
          is_audit: boolean
          metadata: NonNullable<Json>
          new_value: Json | null
          occurred_at: string
          path: string
          previous_value: Json | null
          product_scope: string
          project_id: string | null
          source_module: string
          status: string
          task_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_role?: string
          agency_id?: string | null
          brand_workspace_id?: string | null
          category: string
          client_id?: string | null
          conversation_id?: string | null
          correlation_id?: string
          dedupe_key: string
          description?: string
          entity_id?: string
          entity_type?: string
          event_type: string
          id?: string
          is_audit?: boolean
          metadata?: NonNullable<Json>
          new_value?: Json | null
          occurred_at?: string
          path?: string
          previous_value?: Json | null
          product_scope: string
          project_id?: string | null
          source_module?: string
          status?: string
          task_id?: string | null
          title: string
        }
        Update: {
          actor_id?: string | null
          actor_role?: string
          agency_id?: string | null
          brand_workspace_id?: string | null
          category?: string
          client_id?: string | null
          conversation_id?: string | null
          correlation_id?: string
          dedupe_key?: string
          description?: string
          entity_id?: string
          entity_type?: string
          event_type?: string
          id?: string
          is_audit?: boolean
          metadata?: NonNullable<Json>
          new_value?: Json | null
          occurred_at?: string
          path?: string
          previous_value?: Json | null
          product_scope?: string
          project_id?: string | null
          source_module?: string
          status?: string
          task_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_events_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_events_brand_workspace_id_fkey"
            columns: ["brand_workspace_id"]
            isOneToOne: false
            referencedRelation: "brand_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      agencies: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      agency_activity_log: {
        Row: {
          action: string
          actor_id: string | null
          agency_id: string
          created_at: string
          detail: string
          id: string
          path: string
          target: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          agency_id: string
          created_at?: string
          detail?: string
          id?: string
          path?: string
          target?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          agency_id?: string
          created_at?: string
          detail?: string
          id?: string
          path?: string
          target?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_activity_log_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_client_messages: {
        Row: {
          agency_id: string
          body: string
          channel: string
          client_id: string
          created_at: string
          created_by: string
          direction: string
          id: string
          sender_name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          body: string
          channel: string
          client_id: string
          created_at?: string
          created_by: string
          direction?: string
          id?: string
          sender_name?: string
          status?: string
          updated_at?: string
        }
        Update: {
          agency_id?: string
          body?: string
          channel?: string
          client_id?: string
          created_at?: string
          created_by?: string
          direction?: string
          id?: string
          sender_name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_client_messages_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_departments: {
        Row: {
          agency_id: string
          created_at: string
          description: string | null
          id: string
          manager_id: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          description?: string | null
          id?: string
          manager_id?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          description?: string | null
          id?: string
          manager_id?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_departments_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_departments_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "agency_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_departments_manager_same_agency_fkey"
            columns: ["agency_id", "manager_id"]
            isOneToOne: false
            referencedRelation: "agency_members"
            referencedColumns: ["agency_id", "id"]
          },
        ]
      }
      agency_invites: {
        Row: {
          agency_id: string
          created_at: string
          department: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          revoked_at: string | null
          role_id: string
          token_hash: string | null
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          department?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string
          revoked_at?: string | null
          role_id: string
          token_hash?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          agency_id?: string
          created_at?: string
          department?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          revoked_at?: string | null
          role_id?: string
          token_hash?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agency_invites_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_invites_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "agency_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_meetings: {
        Row: {
          agency_id: string
          attendees: string[]
          client_id: string | null
          created_at: string
          created_by: string
          follow_ups: string[]
          id: string
          kind: string
          notes: string
          starts_at: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          attendees?: string[]
          client_id?: string | null
          created_at?: string
          created_by: string
          follow_ups?: string[]
          id?: string
          kind?: string
          notes?: string
          starts_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          agency_id?: string
          attendees?: string[]
          client_id?: string | null
          created_at?: string
          created_by?: string
          follow_ups?: string[]
          id?: string
          kind?: string
          notes?: string
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_meetings_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_members: {
        Row: {
          agency_id: string
          capacity_hours: number
          client_ids: string[]
          created_at: string
          department: string
          display_name: string
          email: string
          id: string
          role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          capacity_hours?: number
          client_ids?: string[]
          created_at?: string
          department?: string
          display_name?: string
          email?: string
          id?: string
          role_id: string
          user_id: string
        }
        Update: {
          agency_id?: string
          capacity_hours?: number
          client_ids?: string[]
          created_at?: string
          department?: string
          display_name?: string
          email?: string
          id?: string
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_members_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agency_members_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "agency_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_roles: {
        Row: {
          agency_id: string
          created_at: string
          id: string
          is_system: boolean
          name: string
          permissions: string[]
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          id?: string
          is_system?: boolean
          name: string
          permissions?: string[]
        }
        Update: {
          agency_id?: string
          created_at?: string
          id?: string
          is_system?: boolean
          name?: string
          permissions?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "agency_roles_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          created_at: string
          feature: string
          id: string
          input_tokens: number
          model: string
          output_tokens: number
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feature: string
          id?: string
          input_tokens?: number
          model: string
          output_tokens?: number
          user_id?: string
          workspace_id?: string
        }
        Update: {
          created_at?: string
          feature?: string
          id?: string
          input_tokens?: number
          model?: string
          output_tokens?: number
          user_id?: string
          workspace_id?: string
        }
        Relationships: []
      }
      assistant_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          meta: NonNullable<Json>
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          role: string
          thread_id: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "assistant_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_threads: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: []
      }
      brand_meetings: {
        Row: {
          agency_id: string
          created_at: string
          created_by: string
          description: string
          id: string
          starts_at: string
          status: string
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          created_by: string
          description?: string
          id?: string
          starts_at: string
          status?: string
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_meetings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "brand_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_members: {
        Row: {
          created_at: string
          display_name: string
          id: string
          role: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id?: string
          role: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "brand_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_messages: {
        Row: {
          agency_id: string
          attachments: string[]
          author_name: string
          body: string
          created_at: string
          created_by: string
          id: string
          read: boolean
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          attachments?: string[]
          author_name?: string
          body: string
          created_at?: string
          created_by: string
          id?: string
          read?: boolean
          workspace_id: string
        }
        Update: {
          agency_id?: string
          attachments?: string[]
          author_name?: string
          body?: string
          created_at?: string
          created_by?: string
          id?: string
          read?: boolean
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_messages_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "brand_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_workspaces: {
        Row: {
          created_at: string
          id: string
          is_demo: boolean
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          is_demo?: boolean
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_demo?: boolean
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          agency_id: string
          archived_at: string | null
          archived_by: string | null
          brand_workspace_id: string | null
          category: string | null
          client_id: string | null
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_organization_brand: boolean
          logo_url: string | null
          metadata: NonNullable<Json>
          name: string
          status: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          archived_at?: string | null
          archived_by?: string | null
          brand_workspace_id?: string | null
          category?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_organization_brand?: boolean
          logo_url?: string | null
          metadata?: NonNullable<Json>
          name: string
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          agency_id?: string
          archived_at?: string | null
          archived_by?: string | null
          brand_workspace_id?: string | null
          category?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_organization_brand?: boolean
          logo_url?: string | null
          metadata?: NonNullable<Json>
          name?: string
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "brands_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brands_brand_workspace_id_fkey"
            columns: ["brand_workspace_id"]
            isOneToOne: false
            referencedRelation: "brand_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_activities: {
        Row: {
          agency_id: string | null
          assigned_to: string | null
          client_id: string | null
          company: string | null
          created_at: string
          id: string
          kind: string
          occurred_on: string | null
          source_file_id: string | null
          source_session_id: string | null
          status: string
          summary: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id?: string | null
          assigned_to?: string | null
          client_id?: string | null
          company?: string | null
          created_at?: string
          id?: string
          kind?: string
          occurred_on?: string | null
          source_file_id?: string | null
          source_session_id?: string | null
          status?: string
          summary: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Update: {
          agency_id?: string | null
          assigned_to?: string | null
          client_id?: string | null
          company?: string | null
          created_at?: string
          id?: string
          kind?: string
          occurred_on?: string | null
          source_file_id?: string | null
          source_session_id?: string | null
          status?: string
          summary?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_activities_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_contacts: {
        Row: {
          agency_id: string | null
          client_id: string | null
          company: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          role: string | null
          source_file_id: string | null
          source_session_id: string | null
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id?: string | null
          client_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          role?: string | null
          source_file_id?: string | null
          source_session_id?: string | null
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Update: {
          agency_id?: string | null
          client_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          role?: string | null
          source_file_id?: string | null
          source_session_id?: string | null
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_contacts_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_leads: {
        Row: {
          agency_id: string | null
          company: string | null
          created_at: string
          email: string | null
          follow_up: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          source: string | null
          source_file_id: string | null
          source_session_id: string | null
          status: string
          updated_at: string
          user_id: string
          website: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          follow_up?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          source?: string | null
          source_file_id?: string | null
          source_session_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          website?: string | null
          workspace_id?: string
        }
        Update: {
          agency_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          follow_up?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          source?: string | null
          source_file_id?: string | null
          source_session_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          website?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_leads_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_accounts: {
        Row: {
          agency_id: string
          slug: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          slug: string
          user_id: string
        }
        Update: {
          agency_id?: string
          slug?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demo_accounts_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "demo_environments"
            referencedColumns: ["agency_id"]
          },
        ]
      }
      demo_environments: {
        Row: {
          agency_id: string
          enabled: boolean
          provisioned_by: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          enabled?: boolean
          provisioned_by: string
        }
        Update: {
          agency_id?: string
          enabled?: boolean
          provisioned_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "demo_environments_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: true
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      import_files: {
        Row: {
          classification: string | null
          client_id: string | null
          confidence: number | null
          created_at: string
          created_count: number
          error: string | null
          error_count: number
          extraction: NonNullable<Json>
          extraction_status: string
          file_name: string
          format: string
          id: string
          imported_at: string | null
          mapping: NonNullable<Json>
          records_found: number
          reporting_period: string | null
          session_id: string
          size_bytes: number
          skipped_count: number
          status: string
          storage_path: string | null
          summary: string | null
          updated_count: number
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          classification?: string | null
          client_id?: string | null
          confidence?: number | null
          created_at?: string
          created_count?: number
          error?: string | null
          error_count?: number
          extraction?: NonNullable<Json>
          extraction_status?: string
          file_name: string
          format: string
          id?: string
          imported_at?: string | null
          mapping?: NonNullable<Json>
          records_found?: number
          reporting_period?: string | null
          session_id: string
          size_bytes?: number
          skipped_count?: number
          status?: string
          storage_path?: string | null
          summary?: string | null
          updated_count?: number
          user_id?: string
          workspace_id?: string
        }
        Update: {
          classification?: string | null
          client_id?: string | null
          confidence?: number | null
          created_at?: string
          created_count?: number
          error?: string | null
          error_count?: number
          extraction?: NonNullable<Json>
          extraction_status?: string
          file_name?: string
          format?: string
          id?: string
          imported_at?: string | null
          mapping?: NonNullable<Json>
          records_found?: number
          reporting_period?: string | null
          session_id?: string
          size_bytes?: number
          skipped_count?: number
          status?: string
          storage_path?: string | null
          summary?: string | null
          updated_count?: number
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_files_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "import_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      import_records: {
        Row: {
          action: string
          created_at: string
          data: NonNullable<Json>
          entity: string
          file_id: string
          id: string
          message: string | null
          previous: Json | null
          row_key: string
          session_id: string
          target_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          data?: NonNullable<Json>
          entity: string
          file_id: string
          id?: string
          message?: string | null
          previous?: Json | null
          row_key: string
          session_id: string
          target_id?: string | null
          user_id?: string
        }
        Update: {
          action?: string
          created_at?: string
          data?: NonNullable<Json>
          entity?: string
          file_id?: string
          id?: string
          message?: string | null
          previous?: Json | null
          row_key?: string
          session_id?: string
          target_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_records_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "import_files"
            referencedColumns: ["id"]
          },
        ]
      }
      import_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          created_count: number
          error_count: number
          id: string
          name: string
          skipped_count: number
          status: string
          updated_count: number
          uploaded_by: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_count?: number
          error_count?: number
          id?: string
          name?: string
          skipped_count?: number
          status?: string
          updated_count?: number
          uploaded_by?: string
          user_id?: string
          workspace_id?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_count?: number
          error_count?: number
          id?: string
          name?: string
          skipped_count?: number
          status?: string
          updated_count?: number
          uploaded_by?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: []
      }
      kb_chunks: {
        Row: {
          chunk_index: number
          content: string
          created_at: string
          document_id: string
          embedding: string
          id: string
          page: number | null
          section: string | null
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          chunk_index: number
          content: string
          created_at?: string
          document_id: string
          embedding: string
          id?: string
          page?: number | null
          section?: string | null
          user_id?: string
          workspace_id?: string
        }
        Update: {
          chunk_index?: number
          content?: string
          created_at?: string
          document_id?: string
          embedding?: string
          id?: string
          page?: number | null
          section?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kb_chunks_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "kb_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_documents: {
        Row: {
          category: string
          chunk_count: number
          collection: string | null
          created_at: string
          error: string | null
          family_id: string
          file_name: string
          format: string
          id: string
          indexed_at: string | null
          is_current: boolean
          ocr: boolean
          page_count: number | null
          size_bytes: number
          status: string
          storage_path: string | null
          uploaded_by: string
          user_id: string
          version: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          chunk_count?: number
          collection?: string | null
          created_at?: string
          error?: string | null
          family_id?: string
          file_name: string
          format: string
          id?: string
          indexed_at?: string | null
          is_current?: boolean
          ocr?: boolean
          page_count?: number | null
          size_bytes?: number
          status?: string
          storage_path?: string | null
          uploaded_by?: string
          user_id?: string
          version?: number
          workspace_id?: string
        }
        Update: {
          category?: string
          chunk_count?: number
          collection?: string | null
          created_at?: string
          error?: string | null
          family_id?: string
          file_name?: string
          format?: string
          id?: string
          indexed_at?: string | null
          is_current?: boolean
          ocr?: boolean
          page_count?: number | null
          size_bytes?: number
          status?: string
          storage_path?: string | null
          uploaded_by?: string
          user_id?: string
          version?: number
          workspace_id?: string
        }
        Relationships: []
      }
      marketing_insights: {
        Row: {
          agency_id: string
          attachment: string
          campaign: string
          channel: string
          client_id: string
          created_at: string
          created_by: string
          evidence: string
          expected_outcome: string
          feedback: string
          id: string
          kpi_affected: string
          observation: string
          priority: string
          recommendation: string
          reviewer_id: string | null
          status: string
          task_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          attachment?: string
          campaign?: string
          channel?: string
          client_id: string
          created_at?: string
          created_by: string
          evidence?: string
          expected_outcome?: string
          feedback?: string
          id?: string
          kpi_affected?: string
          observation: string
          priority?: string
          recommendation: string
          reviewer_id?: string | null
          status?: string
          task_id?: string | null
          updated_at?: string
        }
        Update: {
          agency_id?: string
          attachment?: string
          campaign?: string
          channel?: string
          client_id?: string
          created_at?: string
          created_by?: string
          evidence?: string
          expected_outcome?: string
          feedback?: string
          id?: string
          kpi_affected?: string
          observation?: string
          priority?: string
          recommendation?: string
          reviewer_id?: string | null
          status?: string
          task_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_insights_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_insights_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_report_submissions: {
        Row: {
          agency_id: string
          client_id: string
          created_at: string
          created_by: string
          feedback: string
          id: string
          metrics: NonNullable<Json>
          period_from: string | null
          period_to: string | null
          platform: string
          reviewer_id: string | null
          shared_at: string | null
          shared_by: string | null
          shared_with_brand: boolean
          status: string
          summary: string
          task_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          client_id: string
          created_at?: string
          created_by: string
          feedback?: string
          id?: string
          metrics?: NonNullable<Json>
          period_from?: string | null
          period_to?: string | null
          platform?: string
          reviewer_id?: string | null
          shared_at?: string | null
          shared_by?: string | null
          shared_with_brand?: boolean
          status?: string
          summary?: string
          task_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          agency_id?: string
          client_id?: string
          created_at?: string
          created_by?: string
          feedback?: string
          id?: string
          metrics?: NonNullable<Json>
          period_from?: string | null
          period_to?: string | null
          platform?: string
          reviewer_id?: string | null
          shared_at?: string | null
          shared_by?: string | null
          shared_with_brand?: boolean
          status?: string
          summary?: string
          task_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_report_submissions_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_report_submissions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          created_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string
          created_at: string
          display_name: string
          id: string
          preferences: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string
          created_at?: string
          display_name?: string
          id: string
          preferences?: NonNullable<Json>
        }
        Update: {
          avatar_url?: string
          created_at?: string
          display_name?: string
          id?: string
          preferences?: NonNullable<Json>
        }
        Relationships: []
      }
      team_leave: {
        Row: {
          agency_id: string
          created_at: string
          end_date: string
          id: string
          kind: string
          note: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          start_date: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          end_date: string
          id?: string
          kind?: string
          note?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date: string
          status?: string
          user_id?: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          end_date?: string
          id?: string
          kind?: string
          note?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_leave_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      team_messages: {
        Row: {
          agency_id: string
          author_id: string
          body: string
          created_at: string
          id: string
          kind: string
          mentions: string[]
          project_id: string | null
          task_id: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          author_id?: string
          body: string
          created_at?: string
          id?: string
          kind?: string
          mentions?: string[]
          project_id?: string | null
          task_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          agency_id?: string
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          kind?: string
          mentions?: string[]
          project_id?: string | null
          task_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_messages_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "team_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_messages_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      team_milestones: {
        Row: {
          agency_id: string
          created_at: string
          description: string
          done: boolean
          due: string | null
          id: string
          project_id: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          description?: string
          done?: boolean
          due?: string | null
          id?: string
          project_id: string
          status?: string
          title: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          description?: string
          done?: boolean
          due?: string | null
          id?: string
          project_id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_milestones_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_milestones_project_id_fkey"
            columns: ["project_id", "agency_id"]
            isOneToOne: false
            referencedRelation: "team_projects"
            referencedColumns: ["id", "agency_id"]
          },
        ]
      }
      team_notifications: {
        Row: {
          agency_id: string
          body: string
          created_at: string
          event_key: string | null
          id: string
          link: string | null
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          body?: string
          created_at?: string
          event_key?: string | null
          id?: string
          link?: string | null
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          agency_id?: string
          body?: string
          created_at?: string
          event_key?: string | null
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_notifications_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_notifications_user_agency_fkey"
            columns: ["agency_id", "user_id"]
            isOneToOne: false
            referencedRelation: "agency_members"
            referencedColumns: ["agency_id", "user_id"]
          },
        ]
      }
      team_projects: {
        Row: {
          agency_id: string
          client_id: string | null
          created_at: string
          created_by: string
          deadline: string | null
          deliverables: string
          description: string
          id: string
          member_ids: string[]
          name: string
          owner_id: string
          priority: string
          start_date: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          client_id?: string | null
          created_at?: string
          created_by?: string
          deadline?: string | null
          deliverables?: string
          description?: string
          id?: string
          member_ids?: string[]
          name: string
          owner_id: string
          priority?: string
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          agency_id?: string
          client_id?: string | null
          created_at?: string
          created_by?: string
          deadline?: string | null
          deliverables?: string
          description?: string
          id?: string
          member_ids?: string[]
          name?: string
          owner_id?: string
          priority?: string
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_projects_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      team_task_activity: {
        Row: {
          action: string
          actor_id: string | null
          agency_id: string
          created_at: string
          detail: string
          id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          agency_id: string
          created_at?: string
          detail?: string
          id?: string
          task_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          agency_id?: string
          created_at?: string
          detail?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_task_activity_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      team_task_files: {
        Row: {
          agency_id: string
          created_at: string
          file_name: string
          id: string
          kind: string
          storage_path: string
          task_id: string
          uploaded_by: string
          version: number
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          file_name: string
          id?: string
          kind?: string
          storage_path: string
          task_id: string
          uploaded_by?: string
          version?: number
        }
        Update: {
          agency_id?: string
          created_at?: string
          file_name?: string
          id?: string
          kind?: string
          storage_path?: string
          task_id?: string
          uploaded_by?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_task_files_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_task_files_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "team_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      team_tasks: {
        Row: {
          agency_id: string
          approval_status: string
          assignee_id: string | null
          checklist: NonNullable<Json>
          client_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          deadline: string | null
          description: string
          estimate_hours: number
          id: string
          priority: string
          project_id: string | null
          reviewer_id: string | null
          shared_with_brand: boolean
          start_date: string | null
          status: string
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          approval_status?: string
          assignee_id?: string | null
          checklist?: NonNullable<Json>
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          deadline?: string | null
          description?: string
          estimate_hours?: number
          id?: string
          priority?: string
          project_id?: string | null
          reviewer_id?: string | null
          shared_with_brand?: boolean
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          agency_id?: string
          approval_status?: string
          assignee_id?: string | null
          checklist?: NonNullable<Json>
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          deadline?: string | null
          description?: string
          estimate_hours?: number
          id?: string
          priority?: string
          project_id?: string | null
          reviewer_id?: string | null
          shared_with_brand?: boolean
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_tasks_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "team_projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { _token: string }; Returns: string }
      activity_write_event: { Args: { _payload: Json }; Returns: undefined }
      agency_brand_can_archive: {
        Args: { _agency: string; _brand: string }
        Returns: boolean
      }
      agency_brand_can_manage: {
        Args: { _agency: string; _brand: string }
        Returns: boolean
      }
      agency_brand_is_member: {
        Args: { _agency: string; _brand: string }
        Returns: boolean
      }
      brand_can_manage: { Args: { _workspace: string }; Returns: boolean }
      brand_is_member: { Args: { _workspace: string }; Returns: boolean }
      demo_agency_for_user: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_team_leave_availability: {
        Args: { _agency_id: string }
        Returns: {
          end_date: string
          start_date: string
          user_id: string
        }[]
      }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      marketing_can_review: { Args: { _agency: string }; Returns: boolean }
      marketing_can_see_client: {
        Args: { _agency: string; _client: string }
        Returns: boolean
      }
      marketing_can_share: { Args: { _agency: string }; Returns: boolean }
      match_kb_chunks: {
        Args: {
          match_count?: number
          p_workspace?: string
          query_embedding: string
        }
        Returns: {
          category: string
          content: string
          document_id: string
          file_name: string
          id: string
          page: number
          section: string
          similarity: number
        }[]
      }
      reinvite_team_member: {
        Args: {
          _invite_id: string
          _new_expires_at: string
          _new_token: string
        }
        Returns: string
      }
      review_team_leave_request: {
        Args: { _leave_id: string; _review_note: string; _status: string }
        Returns: string
      }
      submit_access_request: {
        Args: {
          _company_name: string
          _email: string
          _full_name: string
          _intended_use: string
          _operational_challenge: string
          _other_challenge: string
        }
        Returns: boolean
      }
      team_accept_invites: { Args: { _display_name: string }; Returns: number }
      team_acquire_admin_lock: {
        Args: { _agency_id: string; _role_id: string }
        Returns: undefined
      }
      team_can_see_project: { Args: { _project: string }; Returns: boolean }
      team_can_see_task: { Args: { _task: string }; Returns: boolean }
      team_create_agency: {
        Args: { _display_name: string; _name: string }
        Returns: string
      }
      team_has_perm: {
        Args: { _agency: string; _perm: string }
        Returns: boolean
      }
      team_is_member: { Args: { _agency: string }; Returns: boolean }
      team_notify: {
        Args: {
          _agency: string
          _body: string
          _link: string
          _title: string
          _user: string
        }
        Returns: undefined
      }
      team_notify_event: {
        Args: {
          _agency: string
          _body: string
          _event_key: string
          _link: string
          _title: string
          _user: string
        }
        Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
