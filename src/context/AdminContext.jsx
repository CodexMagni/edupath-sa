import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '../lib/supabase'
import { normalizeRole } from '../lib/rbac'

const AdminContext = createContext({})

export function AdminProvider({ children }) {
  const { user, profile } = useAuth()
  const [is_admin, setIsAdmin] = useState(false)
  const [is_staff, setIsStaff] = useState(false)
  const [loading, setLoading] = useState(true)
  const requestId = useRef(0)
  const role = normalizeRole(profile?.role)

  useEffect(() => {
    const currentRequest = ++requestId.current
    let cancelled = false

    if (!user) {
      setIsAdmin(false)
      setIsStaff(false)
      setLoading(false)
      return () => {
        cancelled = true
      }
    }

    setLoading(true)
    setIsAdmin(false)
    setIsStaff(false)

    async function loadAdminStatus() {
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle()

        if (profileError) throw profileError

        const role = normalizeRole(profileData?.role)
        const isAdmin = ['admin', 'system_admin'].includes(role)
        const isStaff = ['admin', 'system_admin', 'staff'].includes(role)

        if (!cancelled && requestId.current === currentRequest) {
          setIsAdmin(isAdmin)
          setIsStaff(isStaff)
        }

      } catch (error) {
        console.error('Could not load admin status:', error.message)
        if (!cancelled && requestId.current === currentRequest) {
          setIsAdmin(false)
          setIsStaff(false)
        }
      } finally {
        if (!cancelled && requestId.current === currentRequest) setLoading(false)
      }
    }

    loadAdminStatus()
    return () => {
      cancelled = true
    }
  }, [user])

  async function updateProfile(updates) {
    if (!user) {
      return {
        data: null,
        error: new Error('You must sign in to update your profile.')
      }
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id)
      .select()
      .single()

    if (!error) {
      // Update local state
      if (updates.role) {
        const nextRole = normalizeRole(updates.role)
        const isAdmin = ['admin', 'system_admin'].includes(nextRole)
        const isStaff = ['admin', 'system_admin', 'staff'].includes(nextRole)
        setIsAdmin(isAdmin)
        setIsStaff(isStaff)
      }
    }

    return { data, error }
  }

  // Check if user can manage a specific record
  function canManage() {
    return Boolean(user && is_admin)
  }

  // Check if user can view a specific feature
  function canView(feature) {
    if (!user || !is_staff) return false

    // Admins can view everything
    if (is_admin) return true

    // Staff can view based on their permissions
    const staffCanView = ['overview', 'courses', 'institutions', 'reports']
    return staffCanView.includes(feature)
  }

  const value = {
    user,
    profile,
    role,
    is_admin,
    is_staff,
    loading,
    updateProfile,
    canManage,
    canView,
    signOut: async () => {
      await supabase.auth.signOut()
    }
  }

  return (
    <AdminContext.Provider value={value}>
      {children}
    </AdminContext.Provider>
  )
}

export const useAdmin = () => {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider')
  return ctx
}
