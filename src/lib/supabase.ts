import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

// Types for our database
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          role: 'patient' | 'doctor' | 'admin'
          specialization: string | null
          institution_id: string | null
          phone: string | null
          birth_date: string | null
          avatar_url: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      institutions: {
        Row: {
          id: string
          name: string
          address: string | null
          license_number: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['institutions']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['institutions']['Insert']>
      }
      medical_records: {
        Row: {
          id: string
          patient_id: string
          doctor_id: string
          institution_id: string | null
          record_type: 'diagnosis' | 'lab_result' | 'prescription' | 'imaging' | 'visit_note'
          title: string
          content: any
          attachments: string[] | null
          is_shared: boolean
          shared_with: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['medical_records']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['medical_records']['Insert']>
      }
      appointments: {
        Row: {
          id: string
          patient_id: string
          doctor_id: string
          institution_id: string | null
          scheduled_at: string
          duration_minutes: number
          status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
          reason: string | null
          notes: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['appointments']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['appointments']['Insert']>
      }
      access_log: {
        Row: {
          id: string
          record_id: string
          accessed_by: string
          action: string | null
          accessed_at: string
        }
        Insert: Omit<Database['public']['Tables']['access_log']['Row'], 'id' | 'accessed_at'>
        Update: Partial<Database['public']['Tables']['access_log']['Insert']>
      }
      messages: {
        Row: {
          id: string
          sender_id: string
          receiver_id: string
          subject: string | null
          body: string
          is_read: boolean
          related_record_id: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['messages']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['messages']['Insert']>
      }
    }
  }
}