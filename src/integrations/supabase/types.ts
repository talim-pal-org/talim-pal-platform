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
      course_completions: {
        Row: {
          completed_at: string
          course_id: string
          id: string
          passed: boolean
          score_percent: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          course_id: string
          id?: string
          passed?: boolean
          score_percent: number
          user_id: string
        }
        Update: {
          completed_at?: string
          course_id?: string
          id?: string
          passed?: boolean
          score_percent?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_completions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "studio_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      equipment_listings: {
        Row: {
          city: string
          created_at: string
          district: string
          equipment_type: string
          id: string
          is_active: boolean
          is_compliance_verified: boolean
          operator_included: boolean
          provider_id: string
          provider_rating: number
          rate_daily_npr: number
          rate_hourly_npr: number | null
          registration_number: string
          state_province: string
          title: string
          verification_id: string | null
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          district: string
          equipment_type: string
          id?: string
          is_active?: boolean
          is_compliance_verified?: boolean
          operator_included?: boolean
          provider_id: string
          provider_rating?: number
          rate_daily_npr: number
          rate_hourly_npr?: number | null
          registration_number: string
          state_province: string
          title: string
          verification_id?: string | null
        }
        Update: {
          city?: string
          created_at?: string
          district?: string
          equipment_type?: string
          id?: string
          is_active?: boolean
          is_compliance_verified?: boolean
          operator_included?: boolean
          provider_id?: string
          provider_rating?: number
          rate_daily_npr?: number
          rate_hourly_npr?: number | null
          registration_number?: string
          state_province?: string
          title?: string
          verification_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipment_listings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipment_listings_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiries: {
        Row: {
          contact_phone: string | null
          course_id: string | null
          created_at: string
          equipment_id: string | null
          id: string
          message: string
          provider_id: string
          sender_id: string
          status: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          contact_phone?: string | null
          course_id?: string | null
          created_at?: string
          equipment_id?: string | null
          id?: string
          message: string
          provider_id: string
          sender_id: string
          status?: string
          target_type: string
        }
        Update: {
          contact_phone?: string | null
          course_id?: string | null
          created_at?: string
          equipment_id?: string | null
          id?: string
          message?: string
          provider_id?: string
          sender_id?: string
          status?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "studio_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiries_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipment_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiries_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiries_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      osh_passports: {
        Row: {
          course_id: string | null
          created_at: string
          enterprise_id: string | null
          id: string
          is_active: boolean
          operator_id: string
          qr_code_hash: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          enterprise_id?: string | null
          id?: string
          is_active?: boolean
          operator_id: string
          qr_code_hash: string
          valid_until: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          enterprise_id?: string | null
          id?: string
          is_active?: boolean
          operator_id?: string
          qr_code_hash?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "osh_passports_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "studio_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "osh_passports_enterprise_id_fkey"
            columns: ["enterprise_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "osh_passports_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      site_gate_logs: {
        Row: {
          access_granted: boolean
          id: string
          inspector_id: string
          missing_compliance_details: NonNullable<Json>
          passport_id: string | null
          qr_code_hash: string
          scanned_at: string
          site_name: string
          verdict: string
        }
        ComputedFields: never
        Insert: {
          access_granted?: boolean
          id?: string
          inspector_id: string
          missing_compliance_details?: NonNullable<Json>
          passport_id?: string | null
          qr_code_hash: string
          scanned_at?: string
          site_name: string
          verdict: string
        }
        Update: {
          access_granted?: boolean
          id?: string
          inspector_id?: string
          missing_compliance_details?: NonNullable<Json>
          passport_id?: string | null
          qr_code_hash?: string
          scanned_at?: string
          site_name?: string
          verdict?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_gate_logs_inspector_id_fkey"
            columns: ["inspector_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "site_gate_logs_passport_id_fkey"
            columns: ["passport_id"]
            isOneToOne: false
            referencedRelation: "osh_passports"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_courses: {
        Row: {
          author_id: string
          created_at: string
          ctevt_code: string | null
          id: string
          is_free: boolean
          is_ohs_compliant: boolean
          is_published: boolean
          modules_json: NonNullable<Json>
          passing_threshold: number
          price_npr: number
          title: string
          trade_category: string
          validity_days: number
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          ctevt_code?: string | null
          id?: string
          is_free?: boolean
          is_ohs_compliant?: boolean
          is_published?: boolean
          modules_json?: NonNullable<Json>
          passing_threshold?: number
          price_npr?: number
          title: string
          trade_category: string
          validity_days?: number
        }
        Update: {
          author_id?: string
          created_at?: string
          ctevt_code?: string | null
          id?: string
          is_free?: boolean
          is_ohs_compliant?: boolean
          is_published?: boolean
          modules_json?: NonNullable<Json>
          passing_threshold?: number
          price_npr?: number
          title?: string
          trade_category?: string
          validity_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "studio_courses_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          page_path: string | null
          status: string
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description: string
          id?: string
          page_path?: string | null
          status?: string
          subject: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          page_path?: string | null
          status?: string
          subject?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      training_vouchers: {
        Row: {
          code: string
          course_id: string
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          is_redeemed: boolean
          redeemed_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          course_id: string
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          is_redeemed?: boolean
          redeemed_by?: string | null
        }
        Update: {
          code?: string
          course_id?: string
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          is_redeemed?: boolean
          redeemed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_vouchers_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "studio_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_vouchers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_vouchers_redeemed_by_fkey"
            columns: ["redeemed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string
          date_of_birth: string | null
          email: string
          full_name: string
          id: string
          is_verified_provider: boolean
          max_seats: number
          organization_name: string | null
          phone_number: string | null
          role: string
          subscription_tier: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_of_birth?: string | null
          email: string
          full_name?: string
          id: string
          is_verified_provider?: boolean
          max_seats?: number
          organization_name?: string | null
          phone_number?: string | null
          role?: string
          subscription_tier?: string
        }
        Update: {
          created_at?: string
          date_of_birth?: string | null
          email?: string
          full_name?: string
          id?: string
          is_verified_provider?: boolean
          max_seats?: number
          organization_name?: string | null
          phone_number?: string | null
          role?: string
          subscription_tier?: string
        }
        Relationships: []
      }
      verifications: {
        Row: {
          created_at: string
          document_number: string
          document_type: string
          document_url: string
          enterprise_id: string | null
          expires_at: string | null
          id: string
          registration_number: string | null
          reviewer_notes: string | null
          subject_dob: string | null
          subject_name: string
          subject_type: string
          user_id: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_number: string
          document_type: string
          document_url: string
          enterprise_id?: string | null
          expires_at?: string | null
          id?: string
          registration_number?: string | null
          reviewer_notes?: string | null
          subject_dob?: string | null
          subject_name: string
          subject_type?: string
          user_id: string
          verification_status?: string
        }
        Update: {
          created_at?: string
          document_number?: string
          document_type?: string
          document_url?: string
          enterprise_id?: string | null
          expires_at?: string | null
          id?: string
          registration_number?: string | null
          reviewer_notes?: string | null
          subject_dob?: string | null
          subject_name?: string
          subject_type?: string
          user_id?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "verifications_enterprise_id_fkey"
            columns: ["enterprise_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_course_passport: { Args: { p_course_id: string }; Returns: Json }
      current_user_role: { Args: Record<PropertyKey, never>; Returns: string }
      current_user_tier: { Args: Record<PropertyKey, never>; Returns: string }
      redeem_training_voucher: { Args: { p_code: string }; Returns: Json }
      verify_site_gate_qr: {
        Args: { p_qr_code_hash: string; p_site_name?: string }
        Returns: Json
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
