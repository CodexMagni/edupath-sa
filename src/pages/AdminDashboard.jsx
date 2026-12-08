import { Link } from 'react-router-dom'
import {
  Building2, MapPin, BookOpen, AlertCircle,
  Clock, TrendingUp, Calendar, FileText, Upload, ShieldCheck, PlusCircle,
  TrendingDown, TrendingUp as TrendingUpIcon, BarChart3
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useAdmin } from '../context/AdminContext'
import { getActivityLogs, getDashboardStats } from '../lib/adminApi'
import Spinner from '../components/Spinner'
import AiStatusCard from '../components/AiStatusCard'
import { useI18n } from '../context/I18nContext'

// Stat Card Component
function StatCard({ title, value, subtitle, icon: Icon, trend, trendLabel, color = 'default' }) {
  const colorClasses = {
    default: 'bg-white border-stone-200',
    primary: 'bg-gradient-to-br from-ink to-stone-800 text-white border-ink',
    success: 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-emerald-600',
    warning: 'bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-600',
    danger: 'bg-gradient-to-br from-red-500 to-red-600 text-white border-red-600',
  }

  return (
    <div className={`rounded-xl border p-6 ${colorClasses[color]} transition-shadow hover:shadow-lg`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest opacity-70 mb-1">
            {title}
          </p>
          <h3 className="font-serif text-4xl">{value}</h3>
          {subtitle && (
            <p className={`text-xs mt-2 ${color === 'default' ? 'text-stone-500' : 'text-white/80'}`}>
              {subtitle}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-lg ${color === 'default' ? 'bg-stone-100 text-ink' : 'bg-white/20'}`}>
          <Icon size={24} />
        </div>
      </div>
      {trend && (
        <div className={`mt-4 flex items-center gap-2 text-xs ${color === 'default' ? 'text-stone-500' : 'text-white/80'}`}>
          {trend === 'up' && <TrendingUpIcon size={12} />}
          {trend === 'down' && <TrendingDown size={12} />}
          <span>{trendLabel}</span>
        </div>
      )}
    </div>
  )
}

export default function AdminDashboard() {
  const { is_admin } = useAdmin()
  const { tr } = useI18n()
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])
  const [activityError, setActivityError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!is_admin) {
      setLoading(false)
      return
    }

    async function loadStats() {
      try {
        const data = await getDashboardStats()
        setStats(data)
      } catch (err) {
        setError(err.message)
      }

      try {
        const result = await getActivityLogs({ page: 1, limit: 5 })
        setActivity(result.data)
      } catch (err) {
        setActivityError(err.message || 'Could not load recent activity.')
      }
      setLoading(false)
    }

    loadStats()
  }, [is_admin])

  if (!is_admin) {
    return (
      <div className="space-y-8">
        <div className="border-b border-stone-300 pb-6">
          <h1 className="page-title">Staff dashboard</h1>
          <p className="page-sub">Review institution and course information available to your account.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Link to="/admin/institutions" className="card flex items-center gap-4 p-6 hover:bg-stone-50">
            <Building2 className="text-ink" size={24} />
            <div>
              <h2 className="font-semibold">Institutions</h2>
              <p className="text-sm text-stone-500">Review active institution information.</p>
            </div>
          </Link>
          <Link to="/admin/courses" className="card flex items-center gap-4 p-6 hover:bg-stone-50">
            <BookOpen className="text-ink" size={24} />
            <div>
              <h2 className="font-semibold">Course catalogue</h2>
              <p className="text-sm text-stone-500">Review published course information.</p>
            </div>
          </Link>
        </div>
        <div className="card border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          Staff task assignments are not configured in this workspace yet. Ask an administrator to assign review work.
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle size={48} className="mx-auto mb-4 text-red-500" />
        <h2 className="text-xl font-semibold text-stone-700">Error Loading Statistics</h2>
        <p className="text-stone-500 mt-2">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="btn-primary mt-6"
        >
          Try Again
        </button>
      </div>
    )
  }

  const institutionTypeStats = [
    { type: 'Public University', count: stats?.institutions?.publicUniversities || 0, color: 'blue' },
    { type: 'Private University', count: stats?.institutions?.privateUniversities || 0, color: 'green' },
    { type: 'Public TVET College', count: stats?.institutions?.publicTvet || 0, color: 'orange' },
    { type: 'Private College', count: stats?.institutions?.privateColleges || 0, color: 'purple' },
    { type: 'Other', count: (stats?.institutions?.other || 0) + (stats?.institutions?.privateHigher || 0), color: 'gray' },
  ]

  const verificationStats = [
    { label: 'Verified', count: stats?.institutions?.verified || 0, color: 'success' },
    { label: 'Pending', count: stats?.institutions?.pending || 0, color: 'warning' },
    { label: 'Unverified', count: stats?.institutions?.unverified || 0, color: 'danger' },
  ]

  const courseStatusStats = [
    { label: 'Verified Courses', count: stats?.courses?.verified || 0, color: 'success' },
    { label: 'Pending Courses', count: stats?.courses?.pending || 0, color: 'warning' },
    { label: 'Unverified Courses', count: stats?.courses?.unverified || 0, color: 'danger' },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-stone-300 pb-6">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-sub">Overview — Administrator</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Institutions"
          value={stats?.institutions?.total || 0}
          subtitle={`${stats?.institutions?.verified || 0} verified`}
          icon={Building2}
          color="primary"
        />
        <StatCard
          title="Total Courses"
          value={stats?.courses?.total || 0}
          subtitle={`${stats?.courses?.verified || 0} verified`}
          icon={BookOpen}
          color="success"
        />
        <StatCard
          title="Pending Verification"
          value={stats?.pendingVerifications || 0}
          subtitle={`${stats?.upcomingIntakes || 0} upcoming intakes`}
          icon={Clock}
          color="warning"
        />
        <StatCard
          title="Campuses"
          value={stats?.campuses || 0}
          subtitle="Across all institutions"
          icon={MapPin}
          color="default"
        />
      </div>

      {/* AI connection (Gemini) */}
      <AiStatusCard />

      {/* Verification Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <h3 className="font-semibold text-sm uppercase tracking-widest mb-6">
              Verification Status
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {verificationStats.map((stat) => (
                <div key={stat.label} className="text-center p-4 rounded-lg bg-stone-50">
                  <p className="text-3xl font-serif text-ink mb-2">{stat.count}</p>
                  <p className="text-xs text-stone-500 uppercase tracking-widest">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Institution Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-stone-200 p-6">
          <h3 className="font-semibold text-sm uppercase tracking-widest mb-6">
            Institutions by Type
          </h3>
          <div className="space-y-4">
            {institutionTypeStats.map((item) => (
              <div key={item.type}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{item.type}</span>
                  <span className="text-sm font-semibold">{item.count}</span>
                </div>
                <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-${item.color}-500`}
                    style={{ width: `${(item.count / (stats?.institutions?.total || 1)) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-6">
          <h3 className="font-semibold text-sm uppercase tracking-widest mb-6">
            Quick Actions
          </h3>
          <div className="space-y-3">
            <Link to="/admin/institutions" className="block p-4 rounded-lg bg-stone-50 hover:bg-stone-100 transition-colors">
              <div className="flex items-center gap-3">
                <Building2 size={18} className="text-ink" />
                <div>
                  <p className="text-sm font-semibold">Manage Institutions</p>
                  <p className="text-xs text-stone-500">Add, edit, or verify institutions</p>
                </div>
              </div>
            </Link>
            <Link to="/admin/courses/add" className="block p-4 rounded-lg bg-stone-50 hover:bg-stone-100 transition-colors">
              <div className="flex items-center gap-3">
                <PlusCircle size={18} className="text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold">Add New Course</p>
                  <p className="text-xs text-stone-500">Create a new course offering</p>
                </div>
              </div>
            </Link>
            <Link to="/admin/verification" className="block p-4 rounded-lg bg-stone-50 hover:bg-stone-100 transition-colors">
              <div className="flex items-center gap-3">
                <ShieldCheck size={18} className="text-amber-600" />
                <div>
                  <p className="text-sm font-semibold">Verification Queue</p>
                  <p className="text-xs text-stone-500">Review pending verifications</p>
                </div>
              </div>
            </Link>
            <Link to="/admin/reports" className="block p-4 rounded-lg bg-stone-50 hover:bg-stone-100 transition-colors">
              <div className="flex items-center gap-3">
                <BarChart3 size={18} className="text-purple-600" />
                <div>
                  <p className="text-sm font-semibold">Generate Reports</p>
                  <p className="text-xs text-stone-500">View system statistics</p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl border border-stone-200 p-6">
        <h3 className="font-semibold text-sm uppercase tracking-widest mb-6">
          Recent Activity
        </h3>
        <div className="space-y-4">
          {activityError ? (
            <p role="alert" className="rounded border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              Recent activity is unavailable: {activityError}. Apply the admin dashboard database migration to enable activity logging.
            </p>
          ) : activity.length === 0 ? (
            <p className="text-sm text-stone-500">No administrative activity has been recorded.</p>
          ) : activity.map((item) => (
            <div key={item.id} className="flex items-start gap-4 rounded-lg bg-stone-50 p-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-ink">
                <span className="text-xs font-semibold text-white">{item.action.slice(0, 2).toUpperCase()}</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">{item.action.replaceAll('_', ' ')}</p>
                <p className="mt-1 text-xs text-stone-500">{item.table_name || 'System'} · {item.user_email || item.user_role || 'Administrator'}</p>
              </div>
              <time className="text-xs text-stone-400" dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time>
            </div>
          ))}
        </div>
        <Link to="/admin/reports" className="block text-center mt-6 text-sm text-ink hover:underline">
          View All Activity Logs →
        </Link>
      </div>
    </div>
  )
}
