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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_invitations: {
        Row: {
          created_at: string
          display_name: string | null
          email: string
          id: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email: string
          id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string
          id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id: string
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      gift_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          position?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      gifts: {
        Row: {
          allow_partial: boolean
          category_id: string | null
          created_at: string
          description: string | null
          external_id: string | null
          id: string
          image_url: string | null
          is_available: boolean
          name: string
          origin: string
          price_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_partial?: boolean
          category_id?: string | null
          created_at?: string
          description?: string | null
          external_id?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          name: string
          origin?: string
          price_cents: number
          updated_at?: string
        }
        Update: {
          allow_partial?: boolean
          category_id?: string | null
          created_at?: string
          description?: string | null
          external_id?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          name?: string
          origin?: string
          price_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gifts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "gift_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      guests: {
        Row: {
          category: string | null
          created_at: string
          full_name: string
          id: string
          invitation_id: string
          position: number
          rsvp_at: string | null
          rsvp_notes: string | null
          rsvp_phone: string | null
          rsvp_responded_by: string | null
          rsvp_status: Database["public"]["Enums"]["rsvp_status"]
          rsvp_updated_by: string | null
          table_label: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          full_name: string
          id?: string
          invitation_id: string
          position?: number
          rsvp_at?: string | null
          rsvp_notes?: string | null
          rsvp_phone?: string | null
          rsvp_responded_by?: string | null
          rsvp_status?: Database["public"]["Enums"]["rsvp_status"]
          rsvp_updated_by?: string | null
          table_label?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          full_name?: string
          id?: string
          invitation_id?: string
          position?: number
          rsvp_at?: string | null
          rsvp_notes?: string | null
          rsvp_phone?: string | null
          rsvp_responded_by?: string | null
          rsvp_status?: Database["public"]["Enums"]["rsvp_status"]
          rsvp_updated_by?: string | null
          table_label?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guests_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          category: string | null
          created_at: string
          group_name: string
          id: string
          notes: string | null
          number: number
          table_label: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          group_name: string
          id?: string
          notes?: string | null
          number: number
          table_label?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          group_name?: string
          id?: string
          notes?: string | null
          number?: number
          table_label?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          dedupe_key: string
          event_type: string
          id: string
          invoice_slug: string | null
          order_nsu: string | null
          outcome: string
          payload: NonNullable<Json>
          payment_id: string | null
          provider: string
          received_at: string
          transaction_nsu: string | null
          verification: Json | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          dedupe_key: string
          event_type: string
          id?: string
          invoice_slug?: string | null
          order_nsu?: string | null
          outcome?: string
          payload?: NonNullable<Json>
          payment_id?: string | null
          provider?: string
          received_at?: string
          transaction_nsu?: string | null
          verification?: Json | null
          verified?: boolean
        }
        Update: {
          dedupe_key?: string
          event_type?: string
          id?: string
          invoice_slug?: string | null
          order_nsu?: string | null
          outcome?: string
          payload?: NonNullable<Json>
          payment_id?: string | null
          provider?: string
          received_at?: string
          transaction_nsu?: string | null
          verification?: Json | null
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          is_test: boolean
          canceled_at: string | null
          capture_method: string | null
          checkout_url: string | null
          created_at: string
          created_by: string | null
          failed_at: string | null
          gift_id: string | null
          id: string
          idempotency_key: string | null
          installments: number | null
          invoice_slug: string | null
          message: string | null
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          order_nsu: string
          origin: Database["public"]["Enums"]["payment_origin"]
          paid_amount_cents: number | null
          paid_at: string | null
          payer_email: string | null
          payer_name: string | null
          payer_phone: string | null
          receipt_path: string | null
          receipt_url: string | null
          refunded_at: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["payment_status"]
          transaction_nsu: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          is_test: boolean
          canceled_at?: string | null
          capture_method?: string | null
          checkout_url?: string | null
          created_at?: string
          created_by?: string | null
          failed_at?: string | null
          gift_id?: string | null
          id?: string
          idempotency_key?: string | null
          installments?: number | null
          invoice_slug?: string | null
          message?: string | null
          method: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          order_nsu: string
          origin: Database["public"]["Enums"]["payment_origin"]
          paid_amount_cents?: number | null
          paid_at?: string | null
          payer_email?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          receipt_path?: string | null
          receipt_url?: string | null
          refunded_at?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          transaction_nsu?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          is_test?: boolean
          canceled_at?: string | null
          capture_method?: string | null
          checkout_url?: string | null
          created_at?: string
          created_by?: string | null
          failed_at?: string | null
          gift_id?: string | null
          id?: string
          idempotency_key?: string | null
          installments?: number | null
          invoice_slug?: string | null
          message?: string | null
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          order_nsu?: string
          origin?: Database["public"]["Enums"]["payment_origin"]
          paid_amount_cents?: number | null
          paid_at?: string | null
          payer_email?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          receipt_path?: string | null
          receipt_url?: string | null
          refunded_at?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          transaction_nsu?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_gift_id_fkey"
            columns: ["gift_id"]
            isOneToOne: false
            referencedRelation: "gifts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      claim_admin_invitation: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
      payment_method: "pix" | "card" | "manual"
      payment_origin:
        | "infinitepay_checkout"
        | "infinitepay_webhook"
        | "pix_static"
        | "manual"
        | "public_site"
      payment_status:
        | "pending"
        | "paid"
        | "refunded"
        | "canceled"
        | "failed"
        | "manual_review"
      rsvp_status: "pending" | "confirmed" | "declined"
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
    Enums: {
      app_role: ["admin"],
      payment_method: ["pix", "card", "manual"],
      payment_origin: [
        "infinitepay_checkout",
        "infinitepay_webhook",
        "pix_static",
        "manual",
        "public_site",
      ],
      payment_status: [
        "pending",
        "paid",
        "refunded",
        "canceled",
        "failed",
        "manual_review",
      ],
      rsvp_status: ["pending", "confirmed", "declined"],
    },
  },
} as const
