export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      rate_limits: {
        Row: {
          created_at: string | null;
          endpoint: string;
          id: string;
          ip_address: unknown;
          request_count: number;
          user_id: string;
          window_start: string;
        };
        Insert: {
          created_at?: string | null;
          endpoint: string;
          id?: string;
          ip_address?: unknown;
          request_count?: number;
          user_id: string;
          window_start?: string;
        };
        Update: {
          created_at?: string | null;
          endpoint?: string;
          id?: string;
          ip_address?: unknown;
          request_count?: number;
          user_id?: string;
          window_start?: string;
        };
        Relationships: [];
      };
      real_estate_favorites: {
        Row: {
          created_at: string | null;
          id: string;
          real_estate_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          real_estate_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          real_estate_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'real_estate_favorites_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_favorites_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
      real_estate_reports: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string;
          real_estate_id: string;
          reason: string;
          reported_by_user_id: string | null;
          status: string | null;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          real_estate_id: string;
          reason: string;
          reported_by_user_id?: string | null;
          status?: string | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          real_estate_id?: string;
          reason?: string;
          reported_by_user_id?: string | null;
          status?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'real_estate_reports_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_reports_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
      real_estate_review_reports: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string;
          real_estate_review_id: string;
          reason: string;
          reported_by_user_id: string | null;
          status: string | null;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          real_estate_review_id: string;
          reason: string;
          reported_by_user_id?: string | null;
          status?: string | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          real_estate_review_id?: string;
          reason?: string;
          reported_by_user_id?: string | null;
          status?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'real_estate_review_reports_real_estate_review_id_fkey';
            columns: ['real_estate_review_id'];
            isOneToOne: false;
            referencedRelation: 'real_estate_reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_review_reports_real_estate_review_id_fkey';
            columns: ['real_estate_review_id'];
            isOneToOne: false;
            referencedRelation: 'real_estate_reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_review_reports_real_estate_review_id_fkey';
            columns: ['real_estate_review_id'];
            isOneToOne: false;
            referencedRelation: 'real_estate_reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      real_estate_review_votes: {
        Row: {
          created_at: string;
          id: string;
          real_estate_review_id: string;
          updated_at: string;
          user_id: string;
          vote_type: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          real_estate_review_id: string;
          updated_at?: string;
          user_id: string;
          vote_type: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          real_estate_review_id?: string;
          updated_at?: string;
          user_id?: string;
          vote_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'real_estate_review_votes_real_estate_review_id_fkey';
            columns: ['real_estate_review_id'];
            isOneToOne: false;
            referencedRelation: 'real_estate_reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_review_votes_real_estate_review_id_fkey';
            columns: ['real_estate_review_id'];
            isOneToOne: false;
            referencedRelation: 'real_estate_reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_review_votes_real_estate_review_id_fkey';
            columns: ['real_estate_review_id'];
            isOneToOne: false;
            referencedRelation: 'real_estate_reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      real_estate_reviews: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          description: string;
          id: string;
          rating: number;
          real_estate_id: string;
          title: string;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          description: string;
          id?: string;
          rating: number;
          real_estate_id: string;
          title: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          description?: string;
          id?: string;
          rating?: number;
          real_estate_id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'real_estate_reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
      real_estate_votes: {
        Row: {
          created_at: string | null;
          id: string;
          real_estate_id: string;
          updated_at: string | null;
          user_id: string;
          vote_type: string;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          real_estate_id: string;
          updated_at?: string | null;
          user_id: string;
          vote_type: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          real_estate_id?: string;
          updated_at?: string | null;
          user_id?: string;
          vote_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'real_estate_votes_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_votes_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
      real_estates: {
        Row: {
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          description: string | null;
          id: string;
          name: string;
          rating: number;
          review_count: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          description?: string | null;
          id?: string;
          name: string;
          rating?: number;
          review_count?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
          rating?: number;
          review_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      review_audit: {
        Row: {
          change_type: string;
          changed_by: string | null;
          created_at: string;
          id: string;
          new_data: Json | null;
          old_data: Json | null;
          review_id: string | null;
        };
        Insert: {
          change_type: string;
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          new_data?: Json | null;
          old_data?: Json | null;
          review_id?: string | null;
        };
        Update: {
          change_type?: string;
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          new_data?: Json | null;
          old_data?: Json | null;
          review_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'review_audit_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_audit_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_audit_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      review_deletions: {
        Row: {
          deleted_at: string;
          deleted_by: string | null;
          deletion_reason: string | null;
          id: string;
          review_created_at: string | null;
          review_id: string | null;
          review_rating: number | null;
          review_title: string | null;
        };
        Insert: {
          deleted_at?: string;
          deleted_by?: string | null;
          deletion_reason?: string | null;
          id?: string;
          review_created_at?: string | null;
          review_id?: string | null;
          review_rating?: number | null;
          review_title?: string | null;
        };
        Update: {
          deleted_at?: string;
          deleted_by?: string | null;
          deletion_reason?: string | null;
          id?: string;
          review_created_at?: string | null;
          review_id?: string | null;
          review_rating?: number | null;
          review_title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'review_deletions_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_deletions_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_deletions_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      review_favorites: {
        Row: {
          created_at: string | null;
          id: string;
          review_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          review_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          review_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'review_favorites_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_favorites_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_favorites_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      storage_deletions: {
        Row: {
          created_at: string;
          id: number;
          is_reservation: boolean;
          not_before: string;
          path: string;
        };
        Insert: {
          created_at?: string;
          id?: never;
          is_reservation?: boolean;
          not_before?: string;
          path: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          is_reservation?: boolean;
          not_before?: string;
          path?: string;
        };
        Relationships: [];
      };
      review_images: {
        Row: {
          created_at: string;
          id: string;
          order: number;
          path: string;
          review_id: string;
          url: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          order?: number;
          path: string;
          review_id: string;
          url: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          order?: number;
          path?: string;
          review_id?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'review_images_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_images_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_images_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      review_reports: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string;
          reason: string;
          reported_by_user_id: string | null;
          review_id: string;
          status: string | null;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          reason: string;
          reported_by_user_id?: string | null;
          review_id: string;
          status?: string | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          reason?: string;
          reported_by_user_id?: string | null;
          review_id?: string;
          status?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'review_reports_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_reports_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_reports_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      review_rooms: {
        Row: {
          area_m2: number | null;
          created_at: string;
          id: string;
          review_id: string;
          room_type: string | null;
          updated_at: string;
        };
        Insert: {
          area_m2?: number | null;
          created_at?: string;
          id?: string;
          review_id: string;
          room_type?: string | null;
          updated_at?: string;
        };
        Update: {
          area_m2?: number | null;
          created_at?: string;
          id?: string;
          review_id?: string;
          room_type?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'review_rooms_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_rooms_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_rooms_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      review_votes: {
        Row: {
          created_at: string;
          id: string;
          review_id: string;
          updated_at: string;
          user_id: string;
          vote_type: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          review_id: string;
          updated_at?: string;
          user_id: string;
          vote_type: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          review_id?: string;
          updated_at?: string;
          user_id?: string;
          vote_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'review_votes_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_votes_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_public';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'review_votes_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews_with_votes_public';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          address_osm_id: string;
          address_text: string;
          apartment_number: string | null;
          created_at: string;
          deleted_at: string | null;
          description: string;
          humidity: string | null;
          id: string;
          latitude: number;
          longitude: number;
          property_type: string | null;
          rating: number;
          real_estate_experience: string | null;
          real_estate_id: string | null;
          summer_comfort: string | null;
          title: string;
          updated_at: string;
          user_id: string | null;
          winter_comfort: string | null;
          zone_rating: number | null;
        };
        Insert: {
          address_osm_id: string;
          address_text: string;
          apartment_number?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          description: string;
          humidity?: string | null;
          id?: string;
          latitude: number;
          longitude: number;
          property_type?: string | null;
          rating: number;
          real_estate_experience?: string | null;
          real_estate_id?: string | null;
          summer_comfort?: string | null;
          title: string;
          updated_at?: string;
          user_id?: string | null;
          winter_comfort?: string | null;
          zone_rating?: number | null;
        };
        Update: {
          address_osm_id?: string;
          address_text?: string;
          apartment_number?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          description?: string;
          humidity?: string | null;
          id?: string;
          latitude?: number;
          longitude?: number;
          property_type?: string | null;
          rating?: number;
          real_estate_experience?: string | null;
          real_estate_id?: string | null;
          summer_comfort?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string | null;
          winter_comfort?: string | null;
          zone_rating?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
      security_logs: {
        Row: {
          action: string | null;
          created_at: string | null;
          endpoint: string | null;
          error_message: string | null;
          id: string;
          ip_address: unknown;
          metadata: Json | null;
          status: string | null;
          user_agent: string | null;
          user_id: string | null;
        };
        Insert: {
          action?: string | null;
          created_at?: string | null;
          endpoint?: string | null;
          error_message?: string | null;
          id?: string;
          ip_address?: unknown;
          metadata?: Json | null;
          status?: string | null;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Update: {
          action?: string | null;
          created_at?: string | null;
          endpoint?: string | null;
          error_message?: string | null;
          id?: string;
          ip_address?: unknown;
          metadata?: Json | null;
          status?: string | null;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      rate_limit_stats: {
        Row: {
          avg_requests_per_window: number | null;
          endpoint: string | null;
          last_request_time: string | null;
          max_requests_per_window: number | null;
          total_requests: number | null;
          unique_users: number | null;
        };
        Relationships: [];
      };
      real_estate_reviews_public: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string | null;
          is_mine: boolean | null;
          rating: number | null;
          real_estate_id: string | null;
          title: string | null;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string | null;
          is_mine?: never;
          rating?: number | null;
          real_estate_id?: string | null;
          title?: string | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string | null;
          is_mine?: never;
          rating?: number | null;
          real_estate_id?: string | null;
          title?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'real_estate_reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
      real_estate_reviews_with_votes_public: {
        Row: {
          created_at: string | null;
          description: string | null;
          dislikes: number | null;
          id: string | null;
          is_mine: boolean | null;
          likes: number | null;
          rating: number | null;
          real_estate_id: string | null;
          title: string | null;
          total_votes: number | null;
          updated_at: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'real_estate_reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'real_estate_reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
      real_estates_public: {
        Row: {
          created_at: string | null;
          deleted_at: string | null;
          description: string | null;
          dislikes: number | null;
          id: string | null;
          is_mine: boolean | null;
          likes: number | null;
          name: string | null;
          rating: number | null;
          review_count: number | null;
          total_votes: number | null;
          updated_at: string | null;
        };
        Relationships: [];
      };
      reviews_public: {
        Row: {
          address_osm_id: string | null;
          address_text: string | null;
          apartment_number: string | null;
          created_at: string | null;
          description: string | null;
          humidity: string | null;
          id: string | null;
          is_mine: boolean | null;
          latitude: number | null;
          longitude: number | null;
          property_type: string | null;
          rating: number | null;
          real_estate_experience: string | null;
          real_estate_id: string | null;
          summer_comfort: string | null;
          title: string | null;
          updated_at: string | null;
          winter_comfort: string | null;
          zone_rating: number | null;
        };
        Insert: {
          address_osm_id?: string | null;
          address_text?: string | null;
          apartment_number?: string | null;
          created_at?: string | null;
          description?: string | null;
          humidity?: string | null;
          id?: string | null;
          is_mine?: never;
          latitude?: number | null;
          longitude?: number | null;
          property_type?: string | null;
          rating?: number | null;
          real_estate_experience?: string | null;
          real_estate_id?: string | null;
          summer_comfort?: string | null;
          title?: string | null;
          updated_at?: string | null;
          winter_comfort?: string | null;
          zone_rating?: number | null;
        };
        Update: {
          address_osm_id?: string | null;
          address_text?: string | null;
          apartment_number?: string | null;
          created_at?: string | null;
          description?: string | null;
          humidity?: string | null;
          id?: string | null;
          is_mine?: never;
          latitude?: number | null;
          longitude?: number | null;
          property_type?: string | null;
          rating?: number | null;
          real_estate_experience?: string | null;
          real_estate_id?: string | null;
          summer_comfort?: string | null;
          title?: string | null;
          updated_at?: string | null;
          winter_comfort?: string | null;
          zone_rating?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews_with_votes_public: {
        Row: {
          address_osm_id: string | null;
          address_text: string | null;
          apartment_number: string | null;
          created_at: string | null;
          description: string | null;
          dislikes: number | null;
          humidity: string | null;
          id: string | null;
          is_mine: boolean | null;
          latitude: number | null;
          likes: number | null;
          longitude: number | null;
          property_type: string | null;
          rating: number | null;
          real_estate_experience: string | null;
          real_estate_id: string | null;
          summer_comfort: string | null;
          title: string | null;
          total_votes: number | null;
          updated_at: string | null;
          winter_comfort: string | null;
          zone_rating: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_real_estate_id_fkey';
            columns: ['real_estate_id'];
            isOneToOne: false;
            referencedRelation: 'real_estates_public';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      check_rate_limit: {
        Args: {
          p_endpoint: string;
          p_max_requests?: number;
          p_window_minutes?: number;
        };
        Returns: boolean;
      };
      check_user_review_for_address: {
        Args: {
          p_apartment_number?: string;
          p_osm_id: string;
          p_property_type?: string;
        };
        Returns: string;
      };
      cleanup_old_security_logs: { Args: never; Returns: undefined };
      cleanup_test_data: { Args: never; Returns: undefined };
      consume_review_image_upload_quota: { Args: never; Returns: boolean };
      create_real_estate: {
        Args: { p_description?: string; p_name: string };
        Returns: Json;
      };
      create_real_estate_review: {
        Args: {
          p_description: string;
          p_rating: number;
          p_real_estate_id: string;
          p_title: string;
        };
        Returns: Json;
      };
      create_review: {
        Args: {
          p_address_osm_id: string;
          p_address_text: string;
          p_apartment_number?: string;
          p_description: string;
          p_humidity?: string;
          p_latitude: number;
          p_longitude: number;
          p_property_type?: string;
          p_rating: number;
          p_real_estate_experience?: string;
          p_real_estate_id?: string;
          p_review_rooms?: Json;
          p_summer_comfort?: string;
          p_title: string;
          p_winter_comfort?: string;
          p_zone_rating?: number;
        };
        Returns: Database['public']['CompositeTypes']['create_review_result'];
        SetofOptions: {
          from: '*';
          to: 'create_review_result';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      delete_real_estate_review_safe: {
        Args: { p_review_id: string };
        Returns: Json;
      };
      delete_review_safe: {
        Args: { review_id_param: string };
        Returns: boolean;
      };
      get_favorite_reviews_by_current_user: {
        Args: never;
        Returns: {
          address_osm_id: string | null;
          address_text: string | null;
          apartment_number: string | null;
          created_at: string | null;
          description: string | null;
          dislikes: number | null;
          humidity: string | null;
          id: string | null;
          is_mine: boolean | null;
          latitude: number | null;
          likes: number | null;
          longitude: number | null;
          property_type: string | null;
          rating: number | null;
          real_estate_experience: string | null;
          real_estate_id: string | null;
          summer_comfort: string | null;
          title: string | null;
          total_votes: number | null;
          updated_at: string | null;
          winter_comfort: string | null;
          zone_rating: number | null;
        }[];
        SetofOptions: {
          from: '*';
          to: 'reviews_with_votes_public';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_featured_reviews: {
        Args: { p_limit?: number };
        Returns: {
          description: string;
          id: string;
          likes: number;
          rating: number;
          region: string | null;
          title: string;
          zone: string | null;
        }[];
      };
      get_home_stats: {
        Args: never;
        Returns: {
          address_count: number;
          real_estate_count: number;
          review_count: number;
        }[];
      };
      get_real_estate_review_by_user: {
        Args: { p_real_estate_id: string };
        Returns: {
          created_at: string | null;
          description: string | null;
          dislikes: number | null;
          id: string | null;
          is_mine: boolean | null;
          likes: number | null;
          rating: number | null;
          real_estate_id: string | null;
          title: string | null;
          total_votes: number | null;
          updated_at: string | null;
        }[];
        SetofOptions: {
          from: '*';
          to: 'real_estate_reviews_with_votes_public';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_real_estate_review_vote_counts: {
        Args: { p_real_estate_review_id: string };
        Returns: {
          dislikes_count: number;
          likes_count: number;
        }[];
      };
      get_real_estate_vote_counts: {
        Args: { p_real_estate_id: string };
        Returns: {
          dislikes_count: number;
          likes_count: number;
        }[];
      };
      get_real_estates_paginated: {
        Args: { p_limit?: number; p_offset?: number };
        Returns: {
          created_at: string | null;
          deleted_at: string | null;
          description: string | null;
          dislikes: number | null;
          id: string | null;
          is_mine: boolean | null;
          likes: number | null;
          name: string | null;
          rating: number | null;
          review_count: number | null;
          total_votes: number | null;
          updated_at: string | null;
        }[];
        SetofOptions: {
          from: '*';
          to: 'real_estates_public';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_review_vote_counts: {
        Args: { p_review_id: string };
        Returns: {
          dislikes_count: number;
          likes_count: number;
        }[];
      };
      get_reviews_by_current_user: {
        Args: never;
        Returns: {
          address_osm_id: string | null;
          address_text: string | null;
          apartment_number: string | null;
          created_at: string | null;
          description: string | null;
          dislikes: number | null;
          humidity: string | null;
          id: string | null;
          is_mine: boolean | null;
          latitude: number | null;
          likes: number | null;
          longitude: number | null;
          property_type: string | null;
          rating: number | null;
          real_estate_experience: string | null;
          real_estate_id: string | null;
          summer_comfort: string | null;
          title: string | null;
          total_votes: number | null;
          updated_at: string | null;
          winter_comfort: string | null;
          zone_rating: number | null;
        }[];
        SetofOptions: {
          from: '*';
          to: 'reviews_with_votes_public';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_reviews_paginated: {
        Args: { p_limit?: number; p_offset?: number };
        Returns: {
          address_osm_id: string | null;
          address_text: string | null;
          apartment_number: string | null;
          created_at: string | null;
          description: string | null;
          humidity: string | null;
          id: string | null;
          is_mine: boolean | null;
          latitude: number | null;
          longitude: number | null;
          property_type: string | null;
          rating: number | null;
          real_estate_experience: string | null;
          real_estate_id: string | null;
          summer_comfort: string | null;
          title: string | null;
          updated_at: string | null;
          winter_comfort: string | null;
          zone_rating: number | null;
        }[];
        SetofOptions: {
          from: '*';
          to: 'reviews_public';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_top_review_zones: {
        Args: { p_limit?: number };
        Returns: {
          avg_zone_rating: number | null;
          latest_review_title: string;
          region: string;
          review_count: number;
          zone: string;
        }[];
      };
      get_user_real_estate_vote: {
        Args: { p_real_estate_id: string };
        Returns: string;
      };
      get_user_review_vote: { Args: { p_review_id: string }; Returns: string };
      get_user_vote_on_real_estate_review: {
        Args: { p_real_estate_review_id: string };
        Returns: string;
      };
      has_user_reported_real_estate: {
        Args: { p_real_estate_id: string };
        Returns: boolean;
      };
      has_user_reported_real_estate_review: {
        Args: { p_review_id: string };
        Returns: boolean;
      };
      has_user_reported_review: {
        Args: { p_review_id: string };
        Returns: boolean;
      };
      is_real_estate_favorite: {
        Args: { p_real_estate_id: string };
        Returns: boolean;
      };
      is_review_favorite: { Args: { p_review_id: string }; Returns: boolean };
      log_security_event: {
        Args: {
          p_action: string;
          p_error_message?: string;
          p_metadata?: Json;
          p_status?: string;
        };
        Returns: undefined;
      };
      moderate_reports: {
        Args: {
          p_moderation_note?: string;
          p_report_id: string;
          p_status: string;
          p_target_type: string;
        };
        Returns: Json;
      };
      report_real_estate: {
        Args: {
          p_description?: string;
          p_real_estate_id: string;
          p_reason: string;
        };
        Returns: Json;
      };
      report_real_estate_review: {
        Args: {
          p_description?: string;
          p_real_estate_review_id: string;
          p_reason: string;
        };
        Returns: Json;
      };
      report_review: {
        Args: { p_description?: string; p_reason: string; p_review_id: string };
        Returns: Json;
      };
      search_reviews_by_address: {
        Args: { p_limit?: number; p_query: string };
        Returns: {
          address_osm_id: string | null;
          address_text: string | null;
          apartment_number: string | null;
          created_at: string | null;
          description: string | null;
          dislikes: number | null;
          humidity: string | null;
          id: string | null;
          is_mine: boolean | null;
          latitude: number | null;
          likes: number | null;
          longitude: number | null;
          property_type: string | null;
          rating: number | null;
          real_estate_experience: string | null;
          real_estate_id: string | null;
          summer_comfort: string | null;
          title: string | null;
          total_votes: number | null;
          updated_at: string | null;
          winter_comfort: string | null;
          zone_rating: number | null;
        }[];
        SetofOptions: {
          from: '*';
          to: 'reviews_with_votes_public';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      search_reviews_nearby: {
        Args: { p_lat: number; p_limit?: number; p_lon: number; p_radius?: number };
        Returns: {
          address_osm_id: string | null;
          address_text: string | null;
          apartment_number: string | null;
          created_at: string | null;
          description: string | null;
          dislikes: number | null;
          humidity: string | null;
          id: string | null;
          is_mine: boolean | null;
          latitude: number | null;
          likes: number | null;
          longitude: number | null;
          property_type: string | null;
          rating: number | null;
          real_estate_experience: string | null;
          real_estate_id: string | null;
          summer_comfort: string | null;
          title: string | null;
          total_votes: number | null;
          updated_at: string | null;
          winter_comfort: string | null;
          zone_rating: number | null;
        }[];
        SetofOptions: {
          from: '*';
          to: 'reviews_with_votes_public';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      toggle_favorite_real_estate: {
        Args: { p_real_estate_id: string };
        Returns: Database['public']['CompositeTypes']['toggle_favorite_result'];
        SetofOptions: {
          from: '*';
          to: 'toggle_favorite_result';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      toggle_favorite_review: { Args: { p_review_id: string }; Returns: Json };
      update_real_estate_review: {
        Args: {
          p_description?: string;
          p_rating?: number;
          p_review_id: string;
          p_title?: string;
        };
        Returns: Json;
      };
      update_review: {
        Args: {
          p_address_osm_id?: string;
          p_address_text?: string;
          p_apartment_number?: string;
          p_description?: string;
          p_humidity?: string;
          p_latitude?: number;
          p_longitude?: number;
          p_property_type?: string;
          p_rating?: number;
          p_real_estate_experience?: string;
          p_real_estate_id?: string;
          p_review_id: string;
          p_review_rooms?: Json;
          p_summer_comfort?: string;
          p_title?: string;
          p_winter_comfort?: string;
          p_zone_rating?: number;
        };
        Returns: Json;
      };
      vote_real_estate: {
        Args: { p_real_estate_id: string; p_vote_type: string };
        Returns: Json;
      };
      vote_real_estate_review: {
        Args: { p_real_estate_review_id: string; p_vote_type: string };
        Returns: Json;
      };
      vote_review: {
        Args: { p_review_id: string; p_vote_type: string };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      create_review_result: {
        success: boolean | null;
        review_id: string | null;
        message: string | null;
        error: string | null;
      };
      toggle_favorite_result: {
        success: boolean | null;
        is_favorite: boolean | null;
        message: string | null;
        error: string | null;
      };
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
