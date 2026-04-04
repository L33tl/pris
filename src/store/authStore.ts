import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

interface User {
  id: string
  email: string
  full_name: string
  role: 'patient' | 'doctor' | 'admin'
  specialization?: string
  institution_id?: string
  avatar_url?: string
}

interface AuthState {
  user: User | null
  isLoading: boolean
  session: any | null
  
  // Actions
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string, role: 'patient' | 'doctor' | 'admin', specialization?: string) => Promise<void>
  signOut: () => Promise<void>
  initialize: () => Promise<void>
  updateProfile: (updates: Partial<User>) => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  session: null,

  initialize: async () => {
    try {
      // Initialize demo seeding in development environment
      if (typeof window !== 'undefined') {
        const { initializeDemoSeeding } = await import('../lib/demoSeeding')
        await initializeDemoSeeding()
      }

      const { data: { session } } = await supabase.auth.getSession()
      
      if (session?.user) {
        // Fetch user profile
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()

        if (error) {
          console.error('Error fetching profile:', error)
          set({ user: null, session: null, isLoading: false })
          return
        }

        set({
          session,
          user: {
            id: session.user.id,
            email: session.user.email!,
            full_name: profile.full_name,
            role: profile.role,
            specialization: profile.specialization || undefined,
            institution_id: profile.institution_id || undefined,
            avatar_url: profile.avatar_url || undefined,
          },
          isLoading: false,
        })
      } else {
        set({ user: null, session: null, isLoading: false })
      }
    } catch (error) {
      console.error('Error initializing auth:', error)
      set({ user: null, session: null, isLoading: false })
    }
  },

  signIn: async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      if (data.user) {
        // Fetch user profile
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single()

        if (profileError) throw profileError

        set({
          session: data.session,
          user: {
            id: data.user.id,
            email: data.user.email!,
            full_name: profile.full_name,
            role: profile.role,
            specialization: profile.specialization || undefined,
            institution_id: profile.institution_id || undefined,
            avatar_url: profile.avatar_url || undefined,
          },
        })

        toast.success(`Welcome back, ${profile.full_name}!`)
      }
    } catch (error: any) {
      console.error('Sign in error:', error)
      toast.error(error.message || 'Failed to sign in')
      throw error
    }
  },

  signUp: async (email: string, password: string, fullName: string, role: 'patient' | 'doctor' | 'admin', specialization?: string) => {
    try {
      // First, create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      })

      if (authError) throw authError

      if (!authData.user) {
        throw new Error('User creation failed')
      }

      // Then create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: authData.user.id,
          full_name: fullName,
          role,
          specialization: role === 'doctor' ? specialization : null,
        })

      if (profileError) {
        // Rollback: delete auth user if profile creation fails
        await supabase.auth.admin.deleteUser(authData.user.id)
        throw profileError
      }

      // For demo purposes, auto-sign in
      await get().signIn(email, password)
      
      toast.success('Account created successfully!')
    } catch (error: any) {
      console.error('Sign up error:', error)
      toast.error(error.message || 'Failed to create account')
      throw error
    }
  },

  signOut: async () => {
    try {
      await supabase.auth.signOut()
      set({ user: null, session: null })
      toast.success('Signed out successfully')
    } catch (error: any) {
      console.error('Sign out error:', error)
      toast.error(error.message || 'Failed to sign out')
    }
  },

  updateProfile: async (updates: Partial<User>) => {
    try {
      const { user } = get()
      if (!user) throw new Error('No user logged in')

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id)

      if (error) throw error

      // Update local state
      set({
        user: {
          ...user,
          ...updates,
        },
      })

      toast.success('Profile updated successfully')
    } catch (error: any) {
      console.error('Update profile error:', error)
      toast.error(error.message || 'Failed to update profile')
      throw error
    }
  },
}))

// Initialize auth on store creation
useAuthStore.getState().initialize()

// Listen for auth changes
supabase.auth.onAuthStateChange(async (event, session) => {
  const { initialize } = useAuthStore.getState()
  
  if (event === 'SIGNED_OUT') {
    useAuthStore.setState({ user: null, session: null })
  } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
    await initialize()
  }
})