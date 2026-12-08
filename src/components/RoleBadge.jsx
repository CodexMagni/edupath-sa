import { getRoleInfo } from '../lib/rbac'

export default function RoleBadge({ role, className = '' }) {
  const { badge, badgeColor } = getRoleInfo(role)

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${badgeColor} ${className}`}
    >
      {badge}
    </span>
  )
}
