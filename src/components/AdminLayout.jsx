import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Building2, MapPin, BookOpen, PlusCircle, FileText,
  Link as LinkIcon, Calendar, ShieldCheck, Upload, Wallet2,
  Users, BarChart3, Settings, Menu, X, LogOut, AlertCircle
} from 'lucide-react'
import { useState } from 'react'
import { useAdmin } from '../context/AdminContext'
import Spinner from './Spinner'
import RoleBadge from './RoleBadge'

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/institutions', label: 'Institutions', icon: Building2 },
  { to: '/admin/campuses', label: 'Campuses', icon: MapPin },
  { to: '/admin/courses', label: 'Course Catalogue', icon: BookOpen },
  { to: '/admin/courses/add', label: 'Add Course', icon: PlusCircle },
  { to: '/admin/requirements', label: 'Course Requirements', icon: FileText },
  { to: '/admin/links', label: 'Course Links', icon: LinkIcon },
  { to: '/admin/intakes', label: 'Intake Management', icon: Calendar },
  { to: '/admin/verification', label: 'Verification', icon: ShieldCheck },
  { to: '/admin/content-review', label: 'Content Approval', icon: FileText },
  { to: '/admin/bulk-import', label: 'Bulk Import', icon: Upload },
  { to: '/admin/funding', label: 'Funding Management', icon: Wallet2 },
  { to: '/admin/learners', label: 'Learners', icon: Users },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/staff', label: 'Staff Management', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/roles', label: 'Role Management', icon: ShieldCheck },
]

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { is_admin, is_staff, loading, signOut, profile } = useAdmin()
  const location = useLocation()
  const navigate = useNavigate()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <Spinner size="lg" />
      </div>
    )
  }

  // Redirect if not authorized
  if (!is_staff) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-stone-400" />
          <h2 className="text-xl font-semibold text-stone-700">Access Restricted</h2>
          <p className="text-stone-500 mt-2">You do not have admin or staff privileges.</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-primary mt-6"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const isActive = (path) => location.pathname === path

  return (
    <div className="flex h-screen overflow-hidden bg-stone-50">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-72 flex-col
          border-r border-stone-300 bg-ink text-stone-100 transition-transform duration-300
          lg:static lg:inset-auto lg:w-72 lg:block
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-700">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-stone-100 text-ink rounded-lg">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 className="font-serif text-lg tracking-tight">Admin Portal</h1>
              <div className="mt-1 flex items-center gap-2">
                <RoleBadge role={profile?.role} />
                <Link
                  to="/dashboard"
                  className="text-[10px] text-stone-400 hover:text-stone-200 underline uppercase tracking-wider"
                >
                  Learner view →
                </Link>
              </div>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-stone-400 hover:text-stone-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4">
          <div className="px-4 pb-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400 px-3 mb-2 block">
              Dashboard
            </span>
            {ADMIN_NAV.slice(0, 4)
              .filter(({ label }) => is_admin || ['Overview', 'Institutions', 'Course Catalogue'].includes(label))
              .map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors
                  ${isActive(to)
                    ? 'bg-stone-800 text-stone-100 font-semibold'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-stone-100'
                  }
                `}
              >
                <Icon size={18} className="text-stone-400 group-hover:text-stone-100" />
                {label}
              </Link>
            ))}
          </div>

          <div className="px-4 pb-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400 px-3 mb-2 block">
              Course Management
            </span>
            {ADMIN_NAV.slice(4, 11)
              .filter(() => is_admin)
              .map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors
                  ${isActive(to)
                    ? 'bg-stone-800 text-stone-100 font-semibold'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-stone-100'
                  }
                `}
              >
                <Icon size={18} className="text-stone-400 group-hover:text-stone-100" />
                {label}
              </Link>
            ))}
          </div>

          <div className="px-4 pb-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400 px-3 mb-2 block">
              System
            </span>
            {ADMIN_NAV.slice(11)
              .filter(({ label }) => is_admin && (profile?.role === 'system_admin' || !['Learners', 'Staff Management', 'Settings', 'User Management', 'Role Management'].includes(label)))
              .map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors
                  ${isActive(to)
                    ? 'bg-stone-800 text-stone-100 font-semibold'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-stone-100'
                  }
                `}
              >
                <Icon size={18} className="text-stone-400 group-hover:text-stone-100" />
                {label}
              </Link>
            ))}
          </div>
        </nav>

        {/* Footer */}
        <div className="border-t border-stone-700 p-4 bg-stone-900/50">
          <div className="flex items-center gap-3 px-2 py-2 mb-2">
            <div className="flex h-9 w-9 items-center justify-center bg-stone-700 text-stone-100 rounded-full font-serif font-bold text-xs border border-stone-600">
              {is_admin ? 'AD' : 'ST'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-stone-200 truncate">
                {profile?.full_name || (is_admin ? 'Administrator' : 'Staff Member')}
              </p>
              <p className="text-2xs text-stone-400 truncate">
                {profile?.role || 'Staff'}
              </p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-stone-300 hover:text-white bg-stone-800 hover:bg-red-900/40 border border-stone-700 hover:border-red-500/40 rounded-lg transition-all"
          >
            <LogOut size={14} className="text-red-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar header */}
        <header className="flex h-14 items-center justify-between border-b border-stone-200 bg-white px-4 md:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-stone-600 hover:text-ink hover:bg-stone-100 rounded transition-colors"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
            <span className="font-serif text-base tracking-tight text-ink font-semibold">
              EduPath SA <span className="font-sans text-xs text-stone-400 font-normal">| Admin Portal</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-ink px-3 py-1.5 rounded border border-stone-200 hover:bg-stone-50 transition-colors"
            >
              <span>Learner View</span>
            </Link>

            <button
              onClick={signOut}
              className="flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 px-3 py-1.5 rounded hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
              title="Sign Out"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline font-medium">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-stone-50 p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
