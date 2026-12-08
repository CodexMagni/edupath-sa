export const ROLE_DEFINITIONS = {
  student: {
    key: 'student',
    label: 'Student',
    badge: 'Student',
    badgeColor: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    dashboard: '/dashboard',
    menu: 'student',
  },
  learner: {
    key: 'student',
    label: 'Student',
    badge: 'Student',
    badgeColor: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    dashboard: '/dashboard',
    menu: 'student',
  },
  staff: {
    key: 'staff',
    label: 'Staff',
    badge: 'Staff',
    badgeColor: 'bg-teal-100 text-teal-700 border-teal-200',
    dashboard: '/admin',
    menu: 'staff',
  },
  admin: {
    key: 'admin',
    label: 'Admin',
    badge: 'Admin',
    badgeColor: 'bg-blue-100 text-blue-700 border-blue-200',
    dashboard: '/admin',
    menu: 'admin',
  },
  content_admin: {
    key: 'content_admin',
    label: 'Content',
    badge: 'Content',
    badgeColor: 'bg-orange-100 text-orange-700 border-orange-200',
    dashboard: '/content',
    menu: 'content',
  },
  system_admin: {
    key: 'system_admin',
    label: 'SysAdmin',
    badge: 'SysAdmin',
    badgeColor: 'bg-violet-100 text-violet-700 border-violet-200',
    dashboard: '/admin',
    menu: 'sysadmin',
  },
}

export const ROLE_VALUES = Object.keys(ROLE_DEFINITIONS)

export function normalizeRole(role) {
  if (!role || typeof role !== 'string') return 'student'

  const normalized = role.trim().toLowerCase()

  if (normalized === 'learner' || normalized === 'student') return 'student'
  if (normalized === 'systemadmin' || normalized === 'system_admin') return 'system_admin'
  if (normalized === 'contentmanager' || normalized === 'content_manager' || normalized === 'content') return 'content_admin'
  if (normalized === 'content_admin') return 'content_admin'
  if (normalized === 'staff' || normalized === 'support_adviser') return 'staff'
  if (normalized === 'admin' || normalized === 'administrator') return 'admin'

  return 'student'
}

export function getRoleInfo(role) {
  const normalized = normalizeRole(role)
  return ROLE_DEFINITIONS[normalized] || ROLE_DEFINITIONS.student
}

export function getDashboardPathForRole(role) {
  return getRoleInfo(role).dashboard
}

export function hasRole(role, allowedRoles) {
  const normalized = normalizeRole(role)
  return Array.isArray(allowedRoles)
    ? allowedRoles.map(normalizeRole).includes(normalized)
    : false
}

export function isAdminRole(role) {
  const normalized = normalizeRole(role)
  return ['admin', 'system_admin'].includes(normalized)
}

export function isPrivilegedRole(role) {
  const normalized = normalizeRole(role)
  return ['admin', 'system_admin', 'staff'].includes(normalized)
}

export function isContentRole(role) {
  return normalizeRole(role) === 'content_admin'
}
