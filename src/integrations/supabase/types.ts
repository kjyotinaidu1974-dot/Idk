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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      eco_transactions: {
        Row: {
          created_at: string
          delta: number
          id: string
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          delta: number
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          delta?: number
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      kb_projects: {
        Row: {
          common_mistakes: string[]
          created_at: string
          creativity_score: number
          difficulty: string
          est_minutes: number
          final_use: string | null
          id: string
          materials: string[]
          safety: string[]
          source_channel: string | null
          steps: Json
          summary: string
          title: string
          tools: string[]
          usefulness_score: number
          waste_reuse_score: number
          waste_types: string[]
        }
        Insert: {
          common_mistakes?: string[]
          created_at?: string
          creativity_score?: number
          difficulty?: string
          est_minutes?: number
          final_use?: string | null
          id?: string
          materials?: string[]
          safety?: string[]
          source_channel?: string | null
          steps?: Json
          summary: string
          title: string
          tools?: string[]
          usefulness_score?: number
          waste_reuse_score?: number
          waste_types?: string[]
        }
        Update: {
          common_mistakes?: string[]
          created_at?: string
          creativity_score?: number
          difficulty?: string
          est_minutes?: number
          final_use?: string | null
          id?: string
          materials?: string[]
          safety?: string[]
          source_channel?: string | null
          steps?: Json
          summary?: string
          title?: string
          tools?: string[]
          usefulness_score?: number
          waste_reuse_score?: number
          waste_types?: string[]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          country: string | null
          created_at: string
          display_name: string | null
          eco_points: number
          email: string | null
          id: string
        }
        Insert: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          eco_points?: number
          email?: string | null
          id: string
        }
        Update: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          eco_points?: number
          email?: string | null
          id?: string
        }
        Relationships: []
      }
      redemptions: {
        Row: {
          created_at: string
          id: string
          item_id: string
          points_spent: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          points_spent: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          points_spent?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "redemptions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "store_items"
            referencedColumns: ["id"]
          },
        ]
      }
      store_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          name: string
          points_cost: number
          sponsor: string | null
          stock: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          points_cost: number
          sponsor?: string | null
          stock?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          points_cost?: number
          sponsor?: string | null
          stock?: number
        }
        Relationships: []
      }
      user_projects: {
        Row: {
          completed_at: string | null
          created_at: string
          detected_materials: string[]
          id: string
          idea: Json
          idea_title: string
          modification: string | null
          points_awarded: number
          proof_path: string | null
          rating: number | null
          status: string
          tutorial: Json | null
          user_id: string
          verification: Json | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          detected_materials?: string[]
          id?: string
          idea?: Json
          idea_title: string
          modification?: string | null
          points_awarded?: number
          proof_path?: string | null
          rating?: number | null
          status?: string
          tutorial?: Json | null
          user_id: string
          verification?: Json | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          detected_materials?: string[]
          id?: string
          idea?: Json
          idea_title?: string
          modification?: string | null
          points_awarded?: number
          proof_path?: string | null
          rating?: number | null
          status?: string
          tutorial?: Json | null
          user_id?: string
          verification?: Json | null
        }
        Relationships: []
      }
    }
    Views: {
      leaderboard: {
        Row: {
          completed_projects: number | null
          country: string | null
          display_name: string | null
          eco_points: number | null
          id: string | null
        }
        Insert: {
          completed_projects?: never
          country?: string | null
          display_name?: never
          eco_points?: number | null
          id?: string | null
        }
        Update: {
          completed_projects?: never
          country?: string | null
          display_name?: never
          eco_points?: number | null
          id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      redeem_item: {
        Args: { _item_id: string }
        Returns: {
          remaining_points: number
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
    Enums: {},
  },
} as const
