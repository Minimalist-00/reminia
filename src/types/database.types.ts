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
      people: {
        Row: {
          id: string
          user_id: string | null
          name: string
          avatar_url: string | null
          tags: string[] | null
          met_at: string | null
          country_code: string | null
          contact_modes: string[] | null
          birth_year: number | null
          birth_date: string | null
          birth_month_day: string | null
          age_difference: number | null
          age_raw: string | null
          age_at_encounter: number | null
          age_updated_at: string | null
          age_memo: string | null
          gender: 'male' | 'female' | 'other' | null
          memo: string | null
          closeness: 'none' | 'level_1' | 'level_2' | 'level_3' | 'special' | null
          custom_order: number
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          avatar_url?: string | null
          tags?: string[] | null
          met_at?: string | null
          country_code?: string | null
          contact_modes?: string[] | null
          birth_year?: number | null
          birth_date?: string | null
          birth_month_day?: string | null
          age_difference?: number | null
          age_raw?: string | null
          age_at_encounter?: number | null
          age_updated_at?: string | null
          age_memo?: string | null
          gender?: 'male' | 'female' | 'other' | null
          memo?: string | null
          closeness?: 'none' | 'level_1' | 'level_2' | 'level_3' | 'special' | null
          custom_order?: number
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string | null
          name?: string
          avatar_url?: string | null
          tags?: string[] | null
          met_at?: string | null
          country_code?: string | null
          contact_modes?: string[] | null
          birth_year?: number | null
          birth_date?: string | null
          birth_month_day?: string | null
          age_difference?: number | null
          age_raw?: string | null
          age_at_encounter?: number | null
          age_updated_at?: string | null
          age_memo?: string | null
          gender?: 'male' | 'female' | 'other' | null
          memo?: string | null
          closeness?: 'none' | 'level_1' | 'level_2' | 'level_3' | 'special' | null
          custom_order?: number
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "people_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      memories: {
        Row: {
          id: string
          person_id: string | null
          title: string | null
          happened_at: string | null
          location: string | null
          description: string | null
          image_urls: string[] | null
          categories: string[] | null
          shared_with_ids: string[] | null
          thumbnail_url: string | null
          is_favorite: boolean
          custom_order: number
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          person_id?: string | null
          title?: string | null
          happened_at?: string | null
          location?: string | null
          description?: string | null
          image_urls?: string[] | null
          categories?: string[] | null
          shared_with_ids?: string[] | null
          thumbnail_url?: string | null
          is_favorite?: boolean
          custom_order?: number
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          person_id?: string | null
          title?: string | null
          happened_at?: string | null
          location?: string | null
          description?: string | null
          image_urls?: string[] | null
          categories?: string[] | null
          shared_with_ids?: string[] | null
          thumbnail_url?: string | null
          is_favorite?: boolean
          custom_order?: number
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "memories_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          id: string
          name: string | null
          avatar_url: string | null
          birth_date: string | null
          theme: 'light' | 'dark' | null
          language: 'ja' | 'en' | null
          tag_order: string[] | null
          category_order: string[] | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id: string
          name?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          theme?: 'light' | 'dark' | null
          language?: 'ja' | 'en' | null
          tag_order?: string[] | null
          category_order?: string[] | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          name?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          theme?: 'light' | 'dark' | null
          language?: 'ja' | 'en' | null
          tag_order?: string[] | null
          category_order?: string[] | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      feedback: {
        Row: {
          id: string
          user_id: string
          type: 'evaluation' | 'request'
          rating: number | null
          content: string
          image_urls: string[] | null
          created_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          type: 'evaluation' | 'request'
          rating?: number | null
          content: string
          image_urls?: string[] | null
          created_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          type?: 'evaluation' | 'request'
          rating?: number | null
          content?: string
          image_urls?: string[] | null
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      ai_api_cache: {
        Row: {
          prompt_hash: string
          response_text: string
          created_at: string | null
        }
        Insert: {
          prompt_hash: string
          response_text: string
          created_at?: string | null
        }
        Update: {
          prompt_hash?: string
          response_text?: string
          created_at?: string | null
        }
        Relationships: []
      }
      ai_usage_logs: {
        Row: {
          id: string
          user_id: string
          created_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_current_user: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      rename_tag: {
        Args: {
          old_tag: string
          new_tag: string
        }
        Returns: undefined
      }
      delete_tag: {
        Args: {
          tag_to_delete: string
        }
        Returns: undefined
      }
      rename_category: {
        Args: {
          old_category: string
          new_category: string
        }
        Returns: undefined
      }
      delete_category: {
        Args: {
          category_to_delete: string
        }
        Returns: undefined
      }
    }
    Enums: {
      closeness_level: 'none' | 'level_1' | 'level_2' | 'level_3' | 'special'
      gender_type: 'male' | 'female' | 'other'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
