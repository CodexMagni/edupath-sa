import { useCallback, useEffect, useState } from 'react'
import { BarChart3, Building2, BookOpen, MapPin, RefreshCw } from 'lucide-react'
import { getActivityLogs, getDashboardStats } from '../lib/adminApi'
import Spinner from '../components/Spinner'

export default function AdminReports() {
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [logError, setLogError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setLogError('')
    try {
      const data = await getDashboardStats()
      setStats(data)
    } catch (loadError) {
      setError(loadError.message || 'Could not load report statistics.')
    }

    try {
      const result = await getActivityLogs({ page: 1, limit: 50 })
      setLogs(result.data)
    } catch (loadError) {
      setLogError(loadError.message || 'Could not load activity logs.')
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>

  const cards = [
    { label: 'Institutions', value: stats?.institutions.total, icon: Building2 },
    { label: 'Courses', value: stats?.courses.total, icon: BookOpen },
    { label: 'Campuses', value: stats?.campuses, icon: MapPin },
    { label: 'Pending verification', value: stats?.pendingVerifications, icon: BarChart3 },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-300 pb-5">
        <div>
          <h1 className="page-title">Platform reports</h1>
          <p className="page-sub">Operational catalogue metrics and recent administrative activity.</p>
        </div>
        <button className="btn-secondary inline-flex items-center gap-2" onClick={load}><RefreshCw size={15} /> Refresh</button>
      </header>

      {error && <div role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div className="card flex items-center justify-between p-5" key={label}>
            <div><p className="text-xs uppercase tracking-widest text-stone-500">{label}</p><p className="mt-2 text-3xl font-semibold">{value ?? '—'}</p></div>
            <Icon className="text-stone-500" size={22} />
          </div>
        ))}
      </div>
      <section className="card">
        <h2 className="mb-4 font-semibold">Administrative activity</h2>
        {logError ? (
          <div role="alert" className="rounded border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            {logError} Ensure the admin dashboard database migration has been applied.
          </div>
        ) : logs.length === 0 ? (
          <p className="text-sm text-stone-500">No administrative activity has been recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-stone-200 text-xs uppercase text-stone-500"><th className="py-3 pr-4">When</th><th className="py-3 pr-4">Action</th><th className="py-3 pr-4">Area</th><th className="py-3">User</th></tr></thead>
              <tbody className="divide-y divide-stone-100">
                {logs.map(log => (
                  <tr key={log.id}>
                    <td className="py-3 pr-4">{log.created_at ? new Date(log.created_at).toLocaleString() : '—'}</td>
                    <td className="py-3 pr-4">{log.action.replaceAll('_', ' ')}</td>
                    <td className="py-3 pr-4">{log.table_name || '—'}</td>
                    <td className="py-3">{log.user_email || log.user_role || log.user_id || 'System'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
