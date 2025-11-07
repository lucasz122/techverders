export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          points: number;
          total_discards: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          points?: number;
          total_discards?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          points?: number;
          total_discards?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      collection_points: {
        Row: {
          id: string;
          name: string;
          address: string;
          city: string;
          state: string;
          latitude: number;
          longitude: number;
          accepted_types: string[];
          hours: string;
          phone: string | null;
          is_active: boolean;
          created_at: string;
        };
      };
      discards: {
        Row: {
          id: string;
          user_id: string;
          collection_point_id: string | null;
          waste_type: string;
          estimated_weight: number;
          points_earned: number;
          created_at: string;
        };
      };
      achievements: {
        Row: {
          id: string;
          name: string;
          description: string;
          icon: string;
          points_required: number;
          discards_required: number;
          created_at: string;
        };
      };
      user_achievements: {
        Row: {
          id: string;
          user_id: string;
          achievement_id: string;
          unlocked_at: string;
        };
      };
      campaigns: {
        Row: {
          id: string;
          title: string;
          content: string;
          image_url: string | null;
          category: string;
          is_active: boolean;
          created_at: string;
        };
      };
      environmental_stats: {
        Row: {
          id: string;
          date: string;
          total_weight: number;
          co2_avoided: number;
          total_discards: number;
          active_users: number;
          updated_at: string;
        };
      };
    };
  };
}
