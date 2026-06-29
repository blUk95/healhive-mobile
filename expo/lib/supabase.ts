import { createClient } from '@supabase/supabase-js';

// Mock Supabase configuration for development
const supabaseUrl = 'https://mock.supabase.co';
const supabaseAnonKey = 'mock-key';

// Create a mock client that won't crash the app
const createMockClient = () => {
  const mockResponse = { data: null, error: null };
  
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve(mockResponse),
          order: () => Promise.resolve(mockResponse)
        })
      }),
      upsert: () => Promise.resolve(mockResponse),
      insert: () => Promise.resolve(mockResponse),
      update: () => Promise.resolve(mockResponse),
      delete: () => Promise.resolve(mockResponse)
    })
  };
};

export const supabase = createMockClient() as any;

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          created_at: string;
          surgery_date: string | null;
          has_onboarded: boolean;
          notifications_enabled: boolean;
          onboarding_data: any | null;
        };
        Insert: {
          id: string;
          created_at?: string;
          surgery_date?: string | null;
          has_onboarded?: boolean;
          notifications_enabled?: boolean;
          onboarding_data?: any | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          surgery_date?: string | null;
          has_onboarded?: boolean;
          notifications_enabled?: boolean;
          onboarding_data?: any | null;
        };
      };
      milestones: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          completed: boolean;
          target_days: number;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          completed?: boolean;
          target_days?: number;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          completed?: boolean;
          target_days?: number;
          created_at?: string;
          completed_at?: string | null;
        };
      };
      moods: {
        Row: {
          id: string;
          user_id: string;
          mood_value: number;
          mood_emoji: string;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          mood_value: number;
          mood_emoji: string;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          mood_value?: number;
          mood_emoji?: string;
          note?: string | null;
          created_at?: string;
        };
      };
    };
  };
};