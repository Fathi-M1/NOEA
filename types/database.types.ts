// ============================================================
// NOEA — Database Types
// Hand-written to match 000_full_schema.sql exactly.
// Replace this file by running:
//   npx supabase gen types typescript --project-id odqwhcvzkxrmxbfeggio
// after applying the schema and logging in with a Supabase PAT.
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id:           string
          email:        string
          display_name: string | null
          avatar_url:   string | null
          created_at:   string
          updated_at:   string
        }
        Insert: {
          id:           string
          email:        string
          display_name?: string | null
          avatar_url?:  string | null
          created_at?:  string
          updated_at?:  string
        }
        Update: {
          id?:           string
          email?:        string
          display_name?: string | null
          avatar_url?:   string | null
          updated_at?:   string
        }
      }
      projects: {
        Row: {
          id:            string
          user_id:       string
          title:         string
          description:   string | null
          status:        Database['public']['Enums']['project_status']
          current_phase: Database['public']['Enums']['project_phase']
          created_at:    string
          updated_at:    string
        }
        Insert: {
          id?:            string
          user_id:        string
          title?:         string
          description?:   string | null
          status?:        Database['public']['Enums']['project_status']
          current_phase?: Database['public']['Enums']['project_phase']
          created_at?:    string
          updated_at?:    string
        }
        Update: {
          title?:         string
          description?:   string | null
          status?:        Database['public']['Enums']['project_status']
          current_phase?: Database['public']['Enums']['project_phase']
          updated_at?:    string
        }
      }
      creative_briefs: {
        Row: {
          id:                   string
          project_id:           string
          goal:                 string
          mood:                 string
          style:                string
          theme:                string
          composition:          string
          palette:              string
          constraints:          Json
          reference_image_urls: Json
          enhanced_prompt:      string
          signature_context:    Json | null
          created_at:           string
          updated_at:           string
        }
        Insert: {
          id?:                   string
          project_id:            string
          goal?:                 string
          mood?:                 string
          style?:                string
          theme?:                string
          composition?:          string
          palette?:              string
          constraints?:          Json
          reference_image_urls?: Json
          enhanced_prompt?:      string
          signature_context?:    Json | null
          created_at?:           string
          updated_at?:           string
        }
        Update: {
          goal?:                 string
          mood?:                 string
          style?:                string
          theme?:                string
          composition?:          string
          palette?:              string
          constraints?:          Json
          reference_image_urls?: Json
          enhanced_prompt?:      string
          signature_context?:    Json | null
          updated_at?:           string
        }
      }
      prompt_history: {
        Row: {
          id:                string
          project_id:        string
          original_prompt:   string
          enhanced_prompt:   string
          granite_reasoning: string | null
          granite_model:     string
          created_at:        string
        }
        Insert: {
          id?:                string
          project_id:         string
          original_prompt?:   string
          enhanced_prompt?:   string
          granite_reasoning?: string | null
          granite_model?:     string
          created_at?:        string
        }
        Update: {
          original_prompt?:   string
          enhanced_prompt?:   string
          granite_reasoning?: string | null
          granite_model?:     string
        }
      }
      generated_images: {
        Row: {
          id:                string
          project_id:        string
          prompt_id:         string | null
          image_url:         string
          provider:          string
          model:             string
          seed:              number | null
          width:             number
          height:            number
          is_selected:       boolean
          generation_params: Json
          phase:             Database['public']['Enums']['project_phase']
          created_at:        string
        }
        Insert: {
          id?:                string
          project_id:         string
          prompt_id?:         string | null
          image_url:          string
          provider?:          string
          model?:             string
          seed?:              number | null
          width?:             number
          height?:            number
          is_selected?:       boolean
          generation_params?: Json
          phase?:             Database['public']['Enums']['project_phase']
          created_at?:        string
        }
        Update: {
          image_url?:         string
          is_selected?:       boolean
          generation_params?: Json
          phase?:             Database['public']['Enums']['project_phase']
        }
      }
      feedback: {
        Row: {
          id:         string
          image_id:   string
          project_id: string
          user_id:    string
          liked:      boolean | null
          favorited:  boolean
          rating:     number | null
          notes:      string | null
          created_at: string
        }
        Insert: {
          id?:        string
          image_id:   string
          project_id: string
          user_id:    string
          liked?:     boolean | null
          favorited?: boolean
          rating?:    number | null
          notes?:     string | null
          created_at?: string
        }
        Update: {
          liked?:    boolean | null
          favorited?: boolean
          rating?:   number | null
          notes?:    string | null
        }
      }
      creative_profiles: {
        Row: {
          user_id:                 string
          style_preferences:       Json
          theme_preferences:       Json
          color_preferences:       Json
          composition_preferences: Json
          mood_preferences:        Json
          constraint_preferences:  Json
          signature_strength:      number
          updated_at:              string
          // Feature 1 (Taste Summary) — lazy-cached one-sentence taste description
          taste_summary:           string | null
          taste_updated_at:        string | null
        }
        Insert: {
          user_id:                  string
          style_preferences?:       Json
          theme_preferences?:       Json
          color_preferences?:       Json
          composition_preferences?: Json
          mood_preferences?:        Json
          constraint_preferences?:  Json
          signature_strength?:      number
          updated_at?:              string
          taste_summary?:           string | null
          taste_updated_at?:        string | null
        }
        Update: {
          style_preferences?:       Json
          theme_preferences?:       Json
          color_preferences?:       Json
          composition_preferences?: Json
          mood_preferences?:        Json
          constraint_preferences?:  Json
          signature_strength?:      number
          updated_at?:              string
          taste_summary?:           string | null
          taste_updated_at?:        string | null
        }
      }
      signature_memory: {
        Row: {
          id:             string
          user_id:        string
          project_id:     string | null
          image_id:       string | null
          category:       Database['public']['Enums']['signature_category']
          observation:    string
          weight:         number
          evidence_count: number
          confidence:     number
          last_seen:      string
          source:         Database['public']['Enums']['signature_source']
          created_at:     string
        }
        Insert: {
          id?:             string
          user_id:         string
          project_id?:     string | null
          image_id?:       string | null
          category:        Database['public']['Enums']['signature_category']
          observation:     string
          weight?:         number
          evidence_count?: number
          confidence?:     number
          last_seen?:      string
          source:          Database['public']['Enums']['signature_source']
          created_at?:     string
        }
        Update: {
          observation?:    string
          weight?:         number
          evidence_count?: number
          confidence?:     number
          last_seen?:      string
        }
      }
      session_analytics: {
        Row: {
          id:         string
          user_id:    string
          project_id: string | null
          event:      Database['public']['Enums']['analytics_event']
          phase:      Database['public']['Enums']['project_phase'] | null
          value_ms:   number | null
          value_int:  number | null
          metadata:   Json
          created_at: string
        }
        Insert: {
          id?:         string
          user_id:     string
          project_id?: string | null
          event:       Database['public']['Enums']['analytics_event']
          phase?:      Database['public']['Enums']['project_phase'] | null
          value_ms?:   number | null
          value_int?:  number | null
          metadata?:   Json
          created_at?: string
        }
        Update: never
      }
    }
    Views:   Record<string, never>
    Functions: Record<string, never>
    Enums: {
      project_status:     'draft' | 'active' | 'completed' | 'archived'
      project_phase:      'sense' | 'sample' | 'shape' | 'stage' | 'complete'
      signature_category: 'style' | 'mood' | 'theme' | 'composition' | 'palette' | 'constraint'
      signature_source:   'like' | 'favorite' | 'selection' | 'regeneration_skip' | 'rating' | 'note'
      analytics_event:    'phase_entered' | 'phase_duration' | 'regeneration_count' | 'image_selected' | 'feedback_given' | 'signature_saved' | 'signature_growth'
    }
  }
}
