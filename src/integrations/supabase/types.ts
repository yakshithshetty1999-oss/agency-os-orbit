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
          meta: Json
          role: string
          thread_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          meta?: Json
          role: string
          thread_id: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          meta?: Json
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
      crm_activities: {
        Row: {
          client_id: string | null
          company: string | null
          created_at: string
          id: string
          kind: string
          occurred_on: string | null
          source_file_id: string | null
          source_session_id: string | null
          summary: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          client_id?: string | null
          company?: string | null
          created_at?: string
          id?: string
          kind?: string
          occurred_on?: string | null
          source_file_id?: string | null
          source_session_id?: string | null
          summary: string
          user_id?: string
          workspace_id?: string
        }
        Update: {
          client_id?: string | null
          company?: string | null
          created_at?: string
          id?: string
          kind?: string
          occurred_on?: string | null
          source_file_id?: string | null
          source_session_id?: string | null
          summary?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: []
      }
      crm_contacts: {
        Row: {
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
        Insert: {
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
        Relationships: []
      }
      crm_leads: {
        Row: {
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
        Insert: {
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
        Relationships: []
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
          extraction: Json
          extraction_status: string
          file_name: string
          format: string
          id: string
          imported_at: string | null
          mapping: Json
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
        Insert: {
          classification?: string | null
          client_id?: string | null
          confidence?: number | null
          created_at?: string
          created_count?: number
          error?: string | null
          error_count?: number
          extraction?: Json
          extraction_status?: string
          file_name: string
          format: string
          id?: string
          imported_at?: string | null
          mapping?: Json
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
          extraction?: Json
          extraction_status?: string
          file_name?: string
          format?: string
          id?: string
          imported_at?: string | null
          mapping?: Json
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
          data: Json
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
        Insert: {
          action: string
          created_at?: string
          data?: Json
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
          data?: Json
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
      profiles: {
        Row: {
          avatar_url: string
          created_at: string
          display_name: string
          id: string
          preferences: Json
        }
        Insert: {
          avatar_url?: string
          created_at?: string
          display_name?: string
          id: string
          preferences?: Json
        }
        Update: {
          avatar_url?: string
          created_at?: string
          display_name?: string
          id?: string
          preferences?: Json
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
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
