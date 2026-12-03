export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      applications: {
        Row: {
          answers: NonNullable<Json>;
          competitive_interest: boolean;
          created_at: string;
          division_ids: number[];
          id: string;
          review_note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["application_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: NonNullable<Json>;
          competitive_interest?: boolean;
          created_at?: string;
          division_ids?: number[];
          id?: string;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["application_status"];
          user_id: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          competitive_interest?: boolean;
          created_at?: string;
          division_ids?: number[];
          id?: string;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["application_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "applications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "applications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "applications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "applications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance: {
        Row: {
          event_id: string;
          status: Database["public"]["Enums"]["attendance_status"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          status: Database["public"]["Enums"]["attendance_status"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          event_id?: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "team_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      channel_messages: {
        Row: {
          author_id: string;
          body: string;
          channel_id: string;
          created_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          body: string;
          channel_id: string;
          created_at?: string;
          id?: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          channel_id?: string;
          created_at?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "channel_messages_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "channel_messages_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "channel_messages_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
        ];
      };
      channels: {
        Row: {
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["channel_kind"];
          name: string;
          sort: number;
          team_id: string | null;
          topic: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["channel_kind"];
          name: string;
          sort?: number;
          team_id?: string | null;
          topic?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["channel_kind"];
          name?: string;
          sort?: number;
          team_id?: string | null;
          topic?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "channels_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "team_records";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "channels_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      divisions: {
        Row: {
          active: boolean;
          id: number;
          name: string;
          short_name: string;
          slug: string;
          sort: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          id?: never;
          name: string;
          short_name: string;
          slug: string;
          sort?: number;
        };
        Update: {
          active?: boolean;
          id?: never;
          name?: string;
          short_name?: string;
          slug?: string;
          sort?: number;
        };
        Relationships: [];
      };
      feed_posts: {
        Row: {
          archived_at: string | null;
          author_id: string | null;
          body: string;
          created_at: string;
          id: string;
          live_since: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          author_id?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          live_since?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          archived_at?: string | null;
          author_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          live_since?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feed_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feed_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gaming_roles: {
        Row: {
          id: number;
          name: string;
          sort: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          name: string;
          sort?: number;
        };
        Update: {
          id?: never;
          name?: string;
          sort?: number;
        };
        Relationships: [];
      };
      member_divisions: {
        Row: {
          division_id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          division_id: number;
          user_id: string;
        };
        Update: {
          division_id?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "member_divisions_division_id_fkey";
            columns: ["division_id"];
            isOneToOne: false;
            referencedRelation: "divisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "member_divisions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "member_divisions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      memberships: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          created_at: string;
          site_role: Database["public"]["Enums"]["site_role"];
          status: Database["public"]["Enums"]["membership_status"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          site_role?: Database["public"]["Enums"]["site_role"];
          status?: Database["public"]["Enums"]["membership_status"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          site_role?: Database["public"]["Enums"]["site_role"];
          status?: Database["public"]["Enums"]["membership_status"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "memberships_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memberships_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memberships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memberships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      metric_snapshots: {
        Row: {
          active_divisions: number;
          active_teams: number;
          competitive_players: number;
          created_at: string;
          division_totals: NonNullable<Json>;
          snapshot_date: string;
          total_members: number;
        };
        ComputedFields: never;
        Insert: {
          active_divisions: number;
          active_teams: number;
          competitive_players: number;
          created_at?: string;
          division_totals?: NonNullable<Json>;
          snapshot_date: string;
          total_members: number;
        };
        Update: {
          active_divisions?: number;
          active_teams?: number;
          competitive_players?: number;
          created_at?: string;
          division_totals?: NonNullable<Json>;
          snapshot_date?: string;
          total_members?: number;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          created_at: string;
          data: NonNullable<Json>;
          id: string;
          kind: string;
          read_at: string | null;
          recipient_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          kind: string;
          read_at?: string | null;
          recipient_id: string;
        };
        Update: {
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          kind?: string;
          read_at?: string | null;
          recipient_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          bio: string | null;
          created_at: string;
          id: string;
          instagram_url: string | null;
          kick_url: string | null;
          preferred_role_id: number | null;
          twitch_url: string | null;
          updated_at: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          id: string;
          instagram_url?: string | null;
          kick_url?: string | null;
          preferred_role_id?: number | null;
          twitch_url?: string | null;
          updated_at?: string;
          username: string;
        };
        Update: {
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          id?: string;
          instagram_url?: string | null;
          kick_url?: string | null;
          preferred_role_id?: number | null;
          twitch_url?: string | null;
          updated_at?: string;
          username?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_preferred_role_id_fkey";
            columns: ["preferred_role_id"];
            isOneToOne: false;
            referencedRelation: "gaming_roles";
            referencedColumns: ["id"];
          },
        ];
      };
      team_achievements: {
        Row: {
          achieved_on: string;
          created_at: string;
          id: string;
          placement: string | null;
          team_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          achieved_on: string;
          created_at?: string;
          id?: string;
          placement?: string | null;
          team_id: string;
          title: string;
        };
        Update: {
          achieved_on?: string;
          created_at?: string;
          id?: string;
          placement?: string | null;
          team_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_achievements_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "team_records";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "team_achievements_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      team_announcements: {
        Row: {
          body: string;
          created_at: string;
          created_by: string | null;
          id: string;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          team_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_announcements_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_announcements_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_announcements_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "team_records";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "team_announcements_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      team_events: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          kind: Database["public"]["Enums"]["event_kind"];
          notes: string | null;
          opponent: string | null;
          opponent_score: number | null;
          placement: number | null;
          result: Database["public"]["Enums"]["match_result"] | null;
          starts_at: string;
          status: Database["public"]["Enums"]["event_status"];
          team_id: string;
          team_score: number | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          kind: Database["public"]["Enums"]["event_kind"];
          notes?: string | null;
          opponent?: string | null;
          opponent_score?: number | null;
          placement?: number | null;
          result?: Database["public"]["Enums"]["match_result"] | null;
          starts_at: string;
          status?: Database["public"]["Enums"]["event_status"];
          team_id: string;
          team_score?: number | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["event_kind"];
          notes?: string | null;
          opponent?: string | null;
          opponent_score?: number | null;
          placement?: number | null;
          result?: Database["public"]["Enums"]["match_result"] | null;
          starts_at?: string;
          status?: Database["public"]["Enums"]["event_status"];
          team_id?: string;
          team_score?: number | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_events_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_events_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_events_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "team_records";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "team_events_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      team_members: {
        Row: {
          in_game_role: string | null;
          is_captain: boolean;
          joined_at: string;
          slot: Database["public"]["Enums"]["roster_slot"];
          team_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          in_game_role?: string | null;
          is_captain?: boolean;
          joined_at?: string;
          slot?: Database["public"]["Enums"]["roster_slot"];
          team_id: string;
          user_id: string;
        };
        Update: {
          in_game_role?: string | null;
          is_captain?: boolean;
          joined_at?: string;
          slot?: Database["public"]["Enums"]["roster_slot"];
          team_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "team_records";
            referencedColumns: ["team_id"];
          },
          {
            foreignKeyName: "team_members_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "member_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      teams: {
        Row: {
          about: string | null;
          active: boolean;
          created_at: string;
          division_id: number;
          id: string;
          logo_path: string | null;
          name: string;
          slug: string;
          tagline: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          about?: string | null;
          active?: boolean;
          created_at?: string;
          division_id: number;
          id?: string;
          logo_path?: string | null;
          name: string;
          slug: string;
          tagline?: string | null;
          updated_at?: string;
        };
        Update: {
          about?: string | null;
          active?: boolean;
          created_at?: string;
          division_id?: number;
          id?: string;
          logo_path?: string | null;
          name?: string;
          slug?: string;
          tagline?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "teams_division_id_fkey";
            columns: ["division_id"];
            isOneToOne: false;
            referencedRelation: "divisions";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      member_directory: {
        Row: {
          approved_at: string | null;
          division_ids: number[] | null;
          id: string;
          is_competitive: boolean | null;
          username: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      team_records: {
        Row: {
          draws: number | null;
          losses: number | null;
          team_id: string;
          wins: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      approve_application: { Args: { p_application: string }; Returns: undefined };
      archive_stale_feed_posts: { Args: Record<PropertyKey, never>; Returns: number };
      can_access_channel: { Args: { p_channel: string }; Returns: boolean };
      can_manage_team: { Args: { p_team: string }; Returns: boolean };
      can_moderate_channel: { Args: { p_channel: string }; Returns: boolean };
      can_post_in_channel: { Args: { p_channel: string }; Returns: boolean };
      can_respond_to_event: { Args: { p_event: string }; Returns: boolean };
      can_view_event_attendance: { Args: { p_event: string }; Returns: boolean };
      get_growth_history: {
        Args: Record<PropertyKey, never>;
        Returns: {
          competitive_players: number;
          snapshot_date: string;
          total_members: number;
        }[];
      };
      get_public_metrics: { Args: Record<PropertyKey, never>; Returns: Json };
      is_admin_or_owner: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_captain_of: { Args: { p_team: string }; Returns: boolean };
      is_member: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_on_team: { Args: { p_team: string }; Returns: boolean };
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean };
      reject_application: { Args: { p_application: string; p_note?: string }; Returns: undefined };
      roster_add: {
        Args: {
          p_role?: string;
          p_slot?: Database["public"]["Enums"]["roster_slot"];
          p_team: string;
          p_user: string;
        };
        Returns: undefined;
      };
      roster_remove: { Args: { p_team: string; p_user: string }; Returns: undefined };
      roster_set_role: {
        Args: { p_role: string; p_team: string; p_user: string };
        Returns: undefined;
      };
      roster_set_slot: {
        Args: {
          p_slot: Database["public"]["Enums"]["roster_slot"];
          p_team: string;
          p_user: string;
        };
        Returns: undefined;
      };
      set_membership: {
        Args: {
          p_role: Database["public"]["Enums"]["site_role"];
          p_status: Database["public"]["Enums"]["membership_status"];
          p_user: string;
        };
        Returns: undefined;
      };
      set_team_captain: { Args: { p_team: string; p_user: string }; Returns: undefined };
      take_metric_snapshot: { Args: Record<PropertyKey, never>; Returns: undefined };
    };
    Enums: {
      application_status: "pending" | "approved" | "rejected";
      attendance_status: "attending" | "tentative" | "unavailable";
      channel_kind: "text" | "voice";
      event_kind: "scrim" | "match" | "tournament" | "training";
      event_status: "scheduled" | "completed" | "cancelled";
      match_result: "win" | "loss" | "draw";
      membership_status: "pending" | "approved" | "rejected" | "removed";
      roster_slot: "starter" | "substitute";
      site_role: "member" | "admin" | "owner";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      application_status: ["pending", "approved", "rejected"],
      attendance_status: ["attending", "tentative", "unavailable"],
      channel_kind: ["text", "voice"],
      event_kind: ["scrim", "match", "tournament", "training"],
      event_status: ["scheduled", "completed", "cancelled"],
      match_result: ["win", "loss", "draw"],
      membership_status: ["pending", "approved", "rejected", "removed"],
      roster_slot: ["starter", "substitute"],
      site_role: ["member", "admin", "owner"],
    },
  },
} as const;
