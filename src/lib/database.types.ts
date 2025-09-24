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
          id: string
          username: string
          status: 'online' | 'away' | 'offline'
          last_seen: string
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          status?: 'online' | 'away' | 'offline'
          last_seen?: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          status?: 'online' | 'away' | 'offline'
          last_seen?: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      chats: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          is_group: boolean
          name: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          is_group?: boolean
          name?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          is_group?: boolean
          name?: string | null
        }
      }
      chat_participants: {
        Row: {
          chat_id: string
          user_id: string
          joined_at: string
          is_admin: boolean
        }
        Insert: {
          chat_id: string
          user_id: string
          joined_at?: string
          is_admin?: boolean
        }
        Update: {
          chat_id?: string
          user_id?: string
          joined_at?: string
          is_admin?: boolean
        }
      }
      messages: {
        Row: {
          id: string
          chat_id: string
          sender_id: string | null
          content: string | null
          type: 'text' | 'image' | 'file'
          created_at: string
          updated_at: string
          file_url: string | null
          file_type: string | null
        }
        Insert: {
          id?: string
          chat_id: string
          sender_id: string | null
          content?: string | null
          type?: 'text' | 'image' | 'file'
          created_at?: string
          updated_at?: string
          file_url?: string | null
          file_type?: string | null
        }
        Update: {
          id?: string
          chat_id?: string
          sender_id?: string | null
          content?: string | null
          type?: 'text' | 'image' | 'file'
          created_at?: string
          updated_at?: string
          file_url?: string | null
          file_type?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_status: 'online' | 'away' | 'offline'
      message_type: 'text' | 'image' | 'file'
    }
  }
}