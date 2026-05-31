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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: Database["public"]["Enums"]["activity_action"]
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          summary: string
          user_id: string
        }
        Insert: {
          action: Database["public"]["Enums"]["activity_action"]
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          summary: string
          user_id: string
        }
        Update: {
          action?: Database["public"]["Enums"]["activity_action"]
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          summary?: string
          user_id?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          archived: boolean
          contact_name: string | null
          created_at: string
          currency: string
          email: string | null
          id: string
          name: string
          user_id: string
        }
        Insert: {
          archived?: boolean
          contact_name?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          id?: string
          name: string
          user_id: string
        }
        Update: {
          archived?: boolean
          contact_name?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          id: string
          is_billable: boolean
          notes: string | null
          project_id: string
          receipt_path: string | null
          spent_date: string
          user_id: string
        }
        Insert: {
          amount: number
          category: string
          created_at?: string
          id?: string
          is_billable?: boolean
          notes?: string | null
          project_id: string
          receipt_path?: string | null
          spent_date?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          is_billable?: boolean
          notes?: string | null
          project_id?: string
          receipt_path?: string | null
          spent_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          currency: string
          default_hourly_rate: number
          full_name: string | null
          id: string
          rounding_increment_minutes: number
          rounding_mode: Database["public"]["Enums"]["rounding_mode"]
          week_start_day: number
        }
        Insert: {
          created_at?: string
          currency?: string
          default_hourly_rate?: number
          full_name?: string | null
          id: string
          rounding_increment_minutes?: number
          rounding_mode?: Database["public"]["Enums"]["rounding_mode"]
          week_start_day?: number
        }
        Update: {
          created_at?: string
          currency?: string
          default_hourly_rate?: number
          full_name?: string | null
          id?: string
          rounding_increment_minutes?: number
          rounding_mode?: Database["public"]["Enums"]["rounding_mode"]
          week_start_day?: number
        }
        Relationships: []
      }
      project_tasks: {
        Row: {
          created_at: string
          hourly_rate: number | null
          id: string
          is_billable: boolean | null
          project_id: string
          task_id: string
        }
        Insert: {
          created_at?: string
          hourly_rate?: number | null
          id?: string
          is_billable?: boolean | null
          project_id: string
          task_id: string
        }
        Update: {
          created_at?: string
          hourly_rate?: number | null
          id?: string
          is_billable?: boolean | null
          project_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          archived: boolean
          billing_type: Database["public"]["Enums"]["billing_type"]
          budget_alert_pct: number
          budget_amount: number | null
          budget_resets_monthly: boolean
          budget_type: Database["public"]["Enums"]["budget_type"]
          client_id: string | null
          code: string | null
          color: string
          created_at: string
          default_hourly_rate: number | null
          fixed_fee_amount: number | null
          id: string
          is_billable_default: boolean
          name: string
          notes: string | null
          user_id: string
        }
        Insert: {
          archived?: boolean
          billing_type?: Database["public"]["Enums"]["billing_type"]
          budget_alert_pct?: number
          budget_amount?: number | null
          budget_resets_monthly?: boolean
          budget_type?: Database["public"]["Enums"]["budget_type"]
          client_id?: string | null
          code?: string | null
          color?: string
          created_at?: string
          default_hourly_rate?: number | null
          fixed_fee_amount?: number | null
          id?: string
          is_billable_default?: boolean
          name: string
          notes?: string | null
          user_id: string
        }
        Update: {
          archived?: boolean
          billing_type?: Database["public"]["Enums"]["billing_type"]
          budget_alert_pct?: number
          budget_amount?: number | null
          budget_resets_monthly?: boolean
          budget_type?: Database["public"]["Enums"]["budget_type"]
          client_id?: string | null
          code?: string | null
          color?: string
          created_at?: string
          default_hourly_rate?: number | null
          fixed_fee_amount?: number | null
          id?: string
          is_billable_default?: boolean
          name?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      report_shares: {
        Row: {
          created_at: string
          filters: Json
          id: string
          name: string
          options: Json
          revoked_at: string | null
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          filters: Json
          id?: string
          name?: string
          options?: Json
          revoked_at?: string | null
          token?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: Json
          id?: string
          name?: string
          options?: Json
          revoked_at?: string | null
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          archived: boolean
          created_at: string
          default_hourly_rate: number | null
          id: string
          is_billable_default: boolean
          name: string
          user_id: string
        }
        Insert: {
          archived?: boolean
          created_at?: string
          default_hourly_rate?: number | null
          id?: string
          is_billable_default?: boolean
          name: string
          user_id: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          default_hourly_rate?: number | null
          id?: string
          is_billable_default?: boolean
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      time_entries: {
        Row: {
          created_at: string
          ended_at: string | null
          hourly_rate_snapshot: number
          id: string
          is_billable: boolean
          is_running: boolean
          locked: boolean
          notes: string | null
          project_id: string
          seconds: number
          spent_date: string
          started_at: string | null
          task_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          ended_at?: string | null
          hourly_rate_snapshot?: number
          id?: string
          is_billable?: boolean
          is_running?: boolean
          locked?: boolean
          notes?: string | null
          project_id: string
          seconds?: number
          spent_date?: string
          started_at?: string | null
          task_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          hourly_rate_snapshot?: number
          id?: string
          is_billable?: boolean
          is_running?: boolean
          locked?: boolean
          notes?: string | null
          project_id?: string
          seconds?: number
          spent_date?: string
          started_at?: string | null
          task_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_vault_secret: { Args: { secret_name: string }; Returns: string }
    }
    Enums: {
      activity_action: "created" | "updated" | "deleted"
      billing_type: "hourly" | "fixed_fee" | "non_billable"
      budget_type: "hours" | "fees" | "none"
      rounding_mode: "nearest" | "up" | "down"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      activity_action: ["created", "updated", "deleted"],
      billing_type: ["hourly", "fixed_fee", "non_billable"],
      budget_type: ["hours", "fees", "none"],
      rounding_mode: ["nearest", "up", "down"],
    },
  },
} as const
