import { supabase } from './supabase'

// Demo account configuration matching seed.sql
export const DEMO_ACCOUNTS = [
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    email: 'patient@demo.com',
    password: 'Demo1234!',
    full_name: 'John Patient',
    role: 'patient' as const,
    institution_id: '11111111-1111-1111-1111-111111111111',
    phone: '+1-555-0101',
    birth_date: '1985-06-15',
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John'
  },
  {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    email: 'patient2@demo.com',
    password: 'Demo1234!',
    full_name: 'Sarah Wilson',
    role: 'patient' as const,
    institution_id: '11111111-1111-1111-1111-111111111111',
    phone: '+1-555-0102',
    birth_date: '1990-03-22',
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah'
  },
  {
    id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
    email: 'doctor@demo.com',
    password: 'Demo1234!',
    full_name: 'Dr. Emily Chen',
    role: 'doctor' as const,
    specialization: 'Cardiology',
    institution_id: '11111111-1111-1111-1111-111111111111',
    phone: '+1-555-0201',
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emily'
  },
  {
    id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
    email: 'doctor2@demo.com',
    password: 'Demo1234!',
    full_name: 'Dr. Michael Rodriguez',
    role: 'doctor' as const,
    specialization: 'Neurology',
    institution_id: '22222222-2222-2222-2222-222222222222',
    phone: '+1-555-0202',
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael'
  },
  {
    id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    email: 'admin@demo.com',
    password: 'Demo1234!',
    full_name: 'Admin User',
    role: 'admin' as const,
    institution_id: '11111111-1111-1111-1111-111111111111',
    phone: '+1-555-0301',
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin'
  }
]

// Check if a demo account exists
async function checkDemoAccountExists(email: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', DEMO_ACCOUNTS.find(acc => acc.email === email)?.id || '')
      .single()

    if (error || !data) {
      return false
    }
    return true
  } catch (error) {
    console.error('Error checking demo account:', error)
    return false
  }
}

// Create a demo account using admin API (requires service role key)
async function createDemoAccount(account: typeof DEMO_ACCOUNTS[0]) {
  try {
    console.log(`Creating demo account: ${account.email}`)
    
    // Note: In production, this would require the service role key
    // For demo purposes, we'll try to sign up normally
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: account.email,
      password: account.password,
    })

    if (authError) {
      // If user already exists, try signing in to get the user ID
      if (authError.message.includes('already registered')) {
        const { data: signInData } = await supabase.auth.signInWithPassword({
          email: account.email,
          password: account.password,
        })
        
        if (signInData?.user) {
          // Update profile with correct data
          const { error: profileError } = await supabase
            .from('profiles')
            .upsert({
              id: signInData.user.id,
              full_name: account.full_name,
              role: account.role,
              specialization: account.specialization || null,
              institution_id: account.institution_id,
              phone: account.phone,
              birth_date: account.birth_date || null,
              avatar_url: account.avatar_url,
              updated_at: new Date().toISOString()
            })

          if (profileError) {
            console.error('Error updating profile:', profileError)
          }
        }
        return
      }
      throw authError
    }

    if (!authData.user) {
      throw new Error('User creation failed')
    }

    // Create profile with the provided UUID (if possible)
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: authData.user.id, // Use actual auth user ID
        full_name: account.full_name,
        role: account.role,
        specialization: account.specialization || null,
        institution_id: account.institution_id,
        phone: account.phone,
        birth_date: account.birth_date || null,
        avatar_url: account.avatar_url,
      })

    if (profileError) {
      console.error('Error creating profile:', profileError)
      throw profileError
    }

    console.log(`Demo account created: ${account.email}`)
  } catch (error: any) {
    console.error(`Failed to create demo account ${account.email}:`, error)
  }
}

// Seed demo data if needed
export async function seedDemoDataIfNeeded() {
  try {
    console.log('Checking if demo data needs seeding...')
    
    // Check if any demo account exists
    const firstAccount = DEMO_ACCOUNTS[0]
    const accountExists = await checkDemoAccountExists(firstAccount.email)
    
    if (accountExists) {
      console.log('Demo accounts already exist, skipping seeding')
      return false
    }

    console.log('Demo accounts not found, starting seeding process...')
    
    // Create all demo accounts
    for (const account of DEMO_ACCOUNTS) {
      await createDemoAccount(account)
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    console.log('Demo accounts seeding completed')
    console.log('Demo accounts have been created! You can now log in with patient@demo.com / doctor@demo.com / admin@demo.com')
    return true
  } catch (error) {
    console.error('Error seeding demo data:', error)
    console.error('Failed to create demo accounts. Please check console for details.')
    return false
  }
}

// Check if we're in a development environment
export function isDevelopmentEnvironment(): boolean {
  return window.location.hostname === 'localhost' ||
         window.location.hostname === '127.0.0.1' ||
         window.location.hostname.includes('local')
}

// Initialize demo seeding on app start (only in development)
export async function initializeDemoSeeding() {
  if (!isDevelopmentEnvironment()) {
    console.log('Not in development environment, skipping demo seeding')
    return
  }

  // Check localStorage flag to avoid seeding on every page load
  const hasSeeded = localStorage.getItem('mediconnect_demo_seeded')
  
  if (hasSeeded === 'true') {
    console.log('Demo data already seeded in this session')
    return
  }

  try {
    const seeded = await seedDemoDataIfNeeded()
    if (seeded) {
      localStorage.setItem('mediconnect_demo_seeded', 'true')
    }
  } catch (error) {
    console.error('Failed to initialize demo seeding:', error)
  }
}