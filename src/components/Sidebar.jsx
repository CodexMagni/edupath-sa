import { Wordmark } from './gallery'
import { NavLink } from 'react-router-dom'
import { useEffect } from 'react'
import {
  LayoutDashboard, Sparkles, FileText, Wallet2, Calculator,
  HeartHandshake, BookOpen, User, Hash, MessageSquare, Users, ShieldCheck,
  Newspaper, BookOpenText, Briefcase, LogOut
} from 'lucide-react'
import clsx from 'clsx'
import { useI18n } from '../context/I18nContext'
import { useAdmin } from '../context/AdminContext'
import { useAuth } from '../context/AuthContext'
import { normalizeRole } from '../lib/rbac'

const STUDENT_NAV = [
  { to: '/dashboard',    label: 'dashboard',    icon: LayoutDashboard },
  { to: '/pathway',      label: 'pathway',      icon: Sparkles },
  { to: '/aps',          label: 'aps',          icon: Hash },
  { to: '/applications', label: 'applications', icon: FileText },
  { to: '/funding',      label: 'funding',      icon: Wallet2 },
  { to: '/costs',        label: 'costs',        icon: Calculator },
  { to: '/wellness',     label: 'wellness',     icon: HeartHandshake },
  { to: '/academic',     label: 'academic',     icon: BookOpen },
  { to: '/community',    label: 'community',    icon: MessageSquare },
  { to: '/events',       label: 'events',       icon: Users },
]

const CONTENT_NAV = [
  { to: '/content', label: 'Overview', icon: LayoutDashboard },
  { to: '/content/items?category=article', label: 'Educational Articles', icon: BookOpenText },
  { to: '/content/items?category=study_resource', label: 'Study Resources', icon: BookOpen },
  { to: '/content/items?category=career_guidance', label: 'Career Guidance', icon: Briefcase },
  { to: '/content/items?category=funding_content', label: 'Funding Content', icon: Wallet2 },
  { to: '/content/items?category=student_support', label: 'Student Support', icon: HeartHandshake },
  { to: '/content/items?category=announcement', label: 'Announcements', icon: Newspaper },
  { to: '/content/items?status=draft', label: 'Drafts', icon: FileText },
  { to: '/content/items?status=pending_review', label: 'Content Approval', icon: ShieldCheck },
]

export default function Sidebar({ isOpen, onClose }) {
  const { tr } = useI18n()
  const { is_staff } = useAdmin()
  const { profile, signOut } = useAuth()
  const role = normalizeRole(profile?.role)
  const navigation = role === 'content_admin' ? CONTENT_NAV : STUDENT_NAV
  useEffect(() => {
    if (!isOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  function renderNavigation() {
    return (
      <>
        <div className="px-3 pb-1 pt-2">
          <span className="section-label px-3">{tr('menu')}</span>
        </div>
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={`${to}-${label}`}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              clsx(isActive ? 'nav-link-active' : 'nav-link', 'mx-1')
            }
          >
            <Icon size={15} className="flex-shrink-0 opacity-70" />
            <span className="truncate">{role === 'content_admin' ? label : tr(label)}</span>
          </NavLink>
        ))}
        {is_staff && role !== 'content_admin' && (
          <div className="pt-2 px-1 mt-2 border-t border-stone-200">
            <NavLink
              to="/admin"
              onClick={onClose}
              className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors mx-1"
            >
              <ShieldCheck size={15} className="text-amber-700 flex-shrink-0" />
              <span>Admin Portal</span>
            </NavLink>
          </div>
        )}
      </>
    )
  }

  function renderProfileLink() {
    return (
      <div className="space-y-1">
        <NavLink
          to="/profile"
          onClick={onClose}
          className={({ isActive }) =>
            clsx(isActive ? 'nav-link-active' : 'nav-link', 'mx-1')
          }
        >
          <User size={15} className="flex-shrink-0 opacity-70" />
          <span>{tr('profile')}</span>
        </NavLink>

        <button
          onClick={() => {
            if (onClose) onClose()
            signOut()
          }}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-stone-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors mx-1"
        >
          <LogOut size={15} className="flex-shrink-0 text-stone-400 group-hover:text-red-600" />
          <span>{tr('sign_out')}</span>
        </button>
      </div>
    )
  }

  function renderSidebar(className, id) {
    return (
      <aside
        id={id}
        className={className}
        style={{ background: '#0a0a0b' }}
      >
        <div className="px-6 py-5 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <div>
              <Wordmark />
              <div className="text-2xs text-stone-500 uppercase tracking-widest mt-0.5">{tr('ai_guidance')}</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 py-3 overflow-y-auto">
          {renderNavigation()}
        </nav>

        <div className="border-t border-stone-200 p-3">
          {renderProfileLink()}
        </div>
      </aside>
    )
  }

  return (
    <>
      {renderSidebar('hidden md:flex flex-col w-60 flex-shrink-0 border-r border-stone-300')}

      {isOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="absolute inset-0 bg-black/40"
            onClick={onClose}
          />
          {renderSidebar('absolute inset-y-0 left-0 flex flex-col w-72 max-w-[85vw] border-r border-stone-300 shadow-xl', 'mobile-navigation-menu')}
        </div>
      )}
    </>
  )
}
