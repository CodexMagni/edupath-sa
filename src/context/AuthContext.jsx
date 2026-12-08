
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { supabase } from '../lib/supabase'
import { ensureProfile } from '../lib/profile'
import { getDashboardPathForRole, normalizeRole } from '../lib/rbac'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const profileRequestId = useRef(0)
  const role = normalizeRole(profile?.role)

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const requestId = ++profileRequestId.current
        const nextUser = session?.user ?? null
        setUser(nextUser)

        if (nextUser) {
          setLoading(true)

          Promise.resolve().then(() => {
            fetchProfile(nextUser.id, requestId)
          })
        } else {
          setProfile(null)
          setLoading(false)
        }
      }
    )

    return () => {
      profileRequestId.current += 1
      subscription.unsubscribe()
    }
  }, [])

  async function fetchProfile(userId, requestId = ++profileRequestId.current) {
    if (!userId) {
      setProfile(null)
      setLoading(false)
      return
    }

    try {
      let { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) throw error

      if (!data) {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!authData.user || authData.user.id !== userId) {
          throw new Error('The signed-in user changed while loading the profile.')
        }

        await ensureProfile(authData.user)
        const profileResult = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle()
        data = profileResult.data
        error = profileResult.error
        if (error) throw error
        if (!data) throw new Error('The student profile could not be created.')
      }

      if (requestId === profileRequestId.current) setProfile(data)
    } catch (error) {
      console.error('Could not load profile:', error.message)
      if (requestId === profileRequestId.current) setProfile(null)
    } finally {
      if (requestId === profileRequestId.current) setLoading(false)
    }
  }

  async function signUp({ email, password, fullName }) {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    })

    return { data, error }
  }

  async function signIn({ email, password }) {
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })

    return { data, error }
  }

  async function signOut() {
    if (user) {
      const { error } = await supabase.auth.signOut()

      if (error) {
        console.error('Sign-out failed:', error.message)
      }
    }

    setUser(null)
    setProfile(null)
  }

  async function updateProfile(updates) {
    if (!user) {
      return {
        data: null,
        error: new Error(
          'You must sign in to update your profile.'
        ),
      }
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'role')) {
      return {
        data: null,
        error: new Error('Roles can only be changed through authorized role management.'),
      }
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select()
      .single()

    if (!error) {
      setProfile(data)
    }

    return { data, error }
  }

  const value = {
    user,
    profile,
    role,
    loading,
    isGuest: false,
    signUp,
    signIn,
    signOut,
    updateProfile,
    fetchProfile: () => fetchProfile(user?.id),
    hasRole: (allowedRoles) => {
      const requested = Array.isArray(allowedRoles)
        ? allowedRoles.map((nextRole) => normalizeRole(nextRole))
        : []

      return requested.includes(role)
    },
    homePath: getDashboardPathForRole(role),
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
