import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { RefreshCw, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import RoleBadge from '../components/RoleBadge'
import { useAuth } from '../context/AuthContext'
import {
  changeManagedUserRole,
  inviteManagedUser,
  listManagedUsers,
  setManagedUserActive,
} from '../lib/userManagementApi'

const ROLES = [
  ['learner', 'Student'],
  ['staff', 'Staff'],
  ['content_admin', 'Content'],
  ['admin', 'Admin'],
  ['system_admin', 'SysAdmin'],
]

const EMPTY_INVITE = { email: '', fullName: '', role: 'learner' }

export default function AdminUserManagement() {
  const { user: currentUser } = useAuth()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const roleFilter = searchParams.get('role') || (
    location.pathname === '/admin/learners' ? 'learner' :
      location.pathname === '/admin/staff' ? 'staff' : ''
  )
  const [users, setUsers] = useState([])
  const [invite, setInvite] = useState(EMPTY_INVITE)
  const [showInvite, setShowInvite] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [workingId, setWorkingId] = useState('')
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const perPage = 50

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await listManagedUsers(page, perPage)
      setUsers(result.users.filter(user => !roleFilter || user.role === roleFilter))
      setHasNext(result.hasNext ?? result.users.length === perPage)
    } catch (loadError) {
      setError(loadError.message || 'Could not load user accounts.')
    } finally {
      setLoading(false)
    }
  }, [page, roleFilter])

  useEffect(() => { loadUsers() }, [loadUsers])

  const title = useMemo(() => {
    const selected = ROLES.find(([role]) => role === roleFilter)
    if (location.pathname === '/admin/roles') return 'Role management'
    return selected ? `${selected[1]} accounts` : 'User management'
  }, [location.pathname, roleFilter])

  async function submitInvite(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await inviteManagedUser(invite)
      toast.success(`Invitation sent to ${invite.email}.`)
      setInvite(EMPTY_INVITE)
      setShowInvite(false)
      await loadUsers()
    } catch (inviteError) {
      toast.error(inviteError.message || 'Could not send invitation.')
    } finally {
      setSaving(false)
    }
  }

  async function updateRole(user, role) {
    if (user.role === role) return
    const previousRole = user.role
    setUsers(current => current.map(item => item.id === user.id ? { ...item, role } : item))
    setWorkingId(user.id)
    try {
      await changeManagedUserRole(user.id, role)
      toast.success('User role updated.')
    } catch (roleError) {
      setUsers(current => current.map(item => item.id === user.id ? { ...item, role: previousRole } : item))
      toast.error(roleError.message || 'Could not change user role.')
    } finally {
      setWorkingId('')
    }
  }

  async function toggleActive(user) {
    const suspended = Boolean(user.banned_until && new Date(user.banned_until) > new Date())
    const nextActive = suspended
    if (!window.confirm(`${nextActive ? 'Reactivate' : 'Suspend'} ${user.email}?`)) return

    setWorkingId(user.id)
    try {
      await setManagedUserActive(user.id, nextActive)
      toast.success(nextActive ? 'Account reactivated.' : 'Account suspended.')
      await loadUsers()
    } catch (statusError) {
      toast.error(statusError.message || 'Could not change account status.')
    } finally {
      setWorkingId('')
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-300 pb-5">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-sub">Send account invitations, assign roles, and suspend or reactivate accounts.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary inline-flex items-center gap-2" onClick={loadUsers}><RefreshCw size={15} /> Refresh</button>
          <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={() => setShowInvite(value => !value)}><UserPlus size={15} /> Invite user</button>
        </div>
      </header>

      {showInvite && (
        <form className="card grid gap-4 md:grid-cols-3" onSubmit={submitInvite}>
          <h2 className="md:col-span-3 font-semibold">Invite an account</h2>
          <label><span className="label">Full name *</span><input className="input" required maxLength={200} value={invite.fullName} onChange={event => setInvite(current => ({ ...current, fullName: event.target.value }))} /></label>
          <label><span className="label">Email *</span><input className="input" type="email" required value={invite.email} onChange={event => setInvite(current => ({ ...current, email: event.target.value }))} /></label>
          <label><span className="label">Role *</span><select className="input" value={invite.role} onChange={event => setInvite(current => ({ ...current, role: event.target.value }))}>{ROLES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <div className="md:col-span-3 flex gap-3">
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Sending invitation…' : 'Send invitation'}</button>
            <button type="button" className="btn-secondary" onClick={() => { setShowInvite(false); setInvite(EMPTY_INVITE) }}>Cancel</button>
          </div>
          <p className="md:col-span-3 text-xs text-stone-500">The recipient sets their password through the Supabase invitation email. This page never handles passwords.</p>
        </form>
      )}

      {error && (
        <div role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          {error} Verify the RBAC database migration and deploy the <code>manage-users</code> Edge Function.
        </div>
      )}

      {loading ? <div className="flex justify-center py-12"><Spinner size="lg" /></div> : !error && (
        <section className="card overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Account controls</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map(user => {
                const suspended = Boolean(user.banned_until && new Date(user.banned_until) > new Date())
                const isSelf = user.id === currentUser?.id
                return (
                  <tr key={user.id}>
                    <td className="px-4 py-3"><p className="font-medium">{user.full_name || 'Name not set'}</p><p className="text-xs text-stone-500">{user.email}</p></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <RoleBadge role={user.role} />
                        <select aria-label={`Role for ${user.email}`} className="input max-w-40 py-1" value={user.role} disabled={workingId === user.id || isSelf} onChange={event => updateRole(user, event.target.value)}>
                          {ROLES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3">{suspended ? 'Suspended' : 'Active'}</td>
                    <td className="px-4 py-3">{user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-3">
                      <button type="button" className="text-sm underline" disabled={workingId === user.id || isSelf} onClick={() => toggleActive(user)}>{suspended ? 'Reactivate' : 'Suspend'}</button>
                    </td>
                  </tr>
                )
              })}
              {!users.length && <tr><td className="px-4 py-8 text-center text-stone-500" colSpan="5">No users found in this view.</td></tr>}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3">
            <button type="button" className="text-sm underline" disabled={page === 1 || loading} onClick={() => setPage(current => current - 1)}>Previous</button>
            <span className="text-xs text-stone-500">Page {page}</span>
            <button type="button" className="text-sm underline" disabled={!hasNext || loading} onClick={() => setPage(current => current + 1)}>Next</button>
          </div>
        </section>
      )}
    </div>
  )
}
