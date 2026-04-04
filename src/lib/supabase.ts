import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'

// Create a mock Supabase client for development
const createMockSupabaseClient = () => {
  console.log('🔧 Using mock Supabase client for development/testing')
  
  const mockUser = {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    email: 'patient@demo.com',
    user_metadata: {},
    aud: 'authenticated',
    created_at: new Date().toISOString(),
    app_metadata: {},
  }

  const mockSession = {
    access_token: 'mock-token',
    refresh_token: 'mock-refresh-token',
    expires_in: 3600,
    expires_at: Date.now() + 3600000,
    token_type: 'bearer',
    user: mockUser,
  }

  const mockProfile = {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    full_name: 'John Patient',
    role: 'patient' as const,
    specialization: null,
    institution_id: '11111111-1111-1111-1111-111111111111',
    phone: '+1-555-0101',
    birth_date: '1985-06-15',
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
    created_at: new Date().toISOString(),
  }

  return {
    auth: {
      getSession: async () => ({
        data: { session: mockSession },
        error: null
      }),
      getUser: async () => ({
        data: { user: mockUser },
        error: null
      }),
      signInWithPassword: async ({ email, password }: { email: string, password: string }) => {
        console.log(`Mock sign in attempt: ${email}`)
        
        // Check against demo accounts
        const demoAccounts = [
          { email: 'patient@demo.com', password: 'Demo1234!', role: 'patient' },
          { email: 'doctor@demo.com', password: 'Demo1234!', role: 'doctor' },
          { email: 'admin@demo.com', password: 'Demo1234!', role: 'admin' },
        ]
        
        const account = demoAccounts.find(acc => acc.email === email && acc.password === password)
        
        if (account) {
          // Return success with appropriate user data
          const userData = {
            ...mockUser,
            email: account.email,
          }
          
          const sessionData = {
            ...mockSession,
            user: userData,
          }
          
          return { 
            data: { 
              user: userData, 
              session: sessionData 
            }, 
            error: null 
          }
        } else {
          return { 
            data: { user: null, session: null }, 
            error: { message: 'Invalid login credentials' } 
          }
        }
      },
      signUp: async () => ({ data: { user: null }, error: { message: 'Mock: Sign up disabled' } }),
      signOut: async () => ({ error: null }),
      onAuthStateChange: (callback: any) => {
        // Mock subscription
        const subscription = {
          data: {
            subscription: {
              unsubscribe: () => {}
            }
          }
        }
        // Call immediately with signed in state
        setTimeout(() => callback('SIGNED_IN', mockSession), 100)
        return subscription
      }
    },
    from: (table: string) => {
      if (table === 'profiles') {
        return {
          select: (columns = '*') => ({
            eq: (column: string, value: string) => ({
              single: async () => {
                if (value === mockUser.id) {
                  return { data: mockProfile, error: null }
                }
                return { data: null, error: { message: 'Profile not found' } }
              }
            }),
            in: (column: string, values: string[]) => ({
              single: async () => ({ data: mockProfile, error: null })
            })
          }),
          insert: (data: any) => ({
            select: () => ({
              single: async () => ({ data: { ...data, id: mockUser.id }, error: null })
            })
          }),
          update: (data: any) => ({
            eq: () => ({
              single: async () => ({ data: { ...mockProfile, ...data }, error: null })
            })
          }),
          upsert: (data: any) => ({
            single: async () => ({ data: { ...mockProfile, ...data }, error: null })
          })
        }
      }
      
      // Mock for medical_records table
      if (table === 'medical_records') {
        const mockMedicalRecords = [
          {
            id: 'record-1',
            patient_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            doctor_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
            institution_id: '11111111-1111-1111-1111-111111111111',
            record_type: 'diagnosis' as const,
            title: 'Annual Physical Examination',
            content: { diagnosis: 'Healthy', notes: 'Patient in good health' },
            attachments: null,
            is_shared: true,
            shared_with: null,
            created_at: '2024-01-15T10:30:00Z',
            updated_at: '2024-01-15T10:30:00Z',
            doctor: { full_name: 'Dr. Emily Chen' }
          },
          {
            id: 'record-2',
            patient_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            doctor_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
            institution_id: '22222222-2222-2222-2222-222222222222',
            record_type: 'lab_result' as const,
            title: 'Blood Test Results',
            content: { results: { glucose: '95 mg/dL', cholesterol: '180 mg/dL' } },
            attachments: ['https://example.com/lab1.pdf'],
            is_shared: false,
            shared_with: null,
            created_at: '2024-02-20T14:45:00Z',
            updated_at: '2024-02-20T14:45:00Z',
            doctor: { full_name: 'Dr. Michael Rodriguez' }
          },
          {
            id: 'record-3',
            patient_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            doctor_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
            institution_id: '11111111-1111-1111-1111-111111111111',
            record_type: 'prescription' as const,
            title: 'Prescription for Antibiotics',
            content: { medication: 'Amoxicillin', dosage: '500mg', frequency: '3 times daily' },
            attachments: null,
            is_shared: true,
            shared_with: null,
            created_at: '2024-03-10T09:15:00Z',
            updated_at: '2024-03-10T09:15:00Z',
            doctor: { full_name: 'Dr. Emily Chen' }
          }
        ];

        // Create a thenable object that mimics Supabase query builder
        const createQueryBuilder = () => {
          let filters: Array<(record: any) => boolean> = [];
          let orderBy: { column: string; ascending: boolean } | null = null;

          const builder = {
            select: (columns = '*') => {
              // columns ignored for mock
              return builder;
            },
            eq: (column: string, value: string) => {
              filters.push((record: any) => record[column] === value);
              return builder;
            },
            order: (column: string, options: { ascending: boolean }) => {
              orderBy = { column, ascending: options.ascending };
              return builder;
            },
            then: (onfulfilled?: any, onrejected?: any) => {
              // Apply filters
              let filtered = mockMedicalRecords;
              for (const filter of filters) {
                filtered = filtered.filter(filter);
              }
              // Apply sorting
              if (orderBy) {
                filtered = filtered.sort((a, b) => {
                  const aVal = a[orderBy.column];
                  const bVal = b[orderBy.column];
                  if (orderBy.ascending) {
                    return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
                  } else {
                    return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
                  }
                });
              }
              // Return promise with data
              return Promise.resolve({ data: filtered, error: null }).then(onfulfilled, onrejected);
            }
          };
          // Make builder thenable
          return Object.assign(builder, { then: builder.then });
        };

        return {
          select: (columns = '*') => createQueryBuilder(),
          insert: () => ({
            select: () => ({
              single: async () => ({ data: null, error: null })
            })
          }),
          update: () => ({
            eq: () => ({
              single: async () => ({ data: null, error: null })
            })
          })
        };
      }
    
      // Mock for other tables
      return {
        select: () => ({
          eq: () => ({
            single: async () => ({ data: null, error: null }),
            maybeSingle: async () => ({ data: null, error: null })
          }),
          in: () => ({
            single: async () => ({ data: null, error: null })
          }),
          order: () => ({
            single: async () => ({ data: null, error: null })
          })
        }),
        insert: () => ({
          select: () => ({
            single: async () => ({ data: null, error: null })
          })
        }),
        update: () => ({
          eq: () => ({
            single: async () => ({ data: null, error: null })
          })
        })
      }
    },
    channel: () => ({
      on: () => ({ subscribe: () => {} })
    })
  }
}

// Always use mock for now to allow testing
export const supabase = createMockSupabaseClient() as any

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