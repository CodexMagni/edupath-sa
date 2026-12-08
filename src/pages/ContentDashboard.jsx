import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpenText, FileText, Sparkles, Newspaper, Plus } from 'lucide-react'
import { getEducationalContent } from '../lib/contentApi'
import Spinner from '../components/Spinner'

export default function ContentDashboard() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getEducationalContent()
      .then(data => { if (active) setItems(data) })
      .catch(loadError => { if (active) setError(loadError.message || 'Could not load content.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const metrics = [
    { label: 'Published', value: items.filter(item => item.status === 'published').length, icon: BookOpenText },
    { label: 'Drafts', value: items.filter(item => item.status === 'draft').length, icon: FileText },
    { label: 'Pending review', value: items.filter(item => item.status === 'pending_review').length, icon: Sparkles },
    { label: 'Announcements', value: items.filter(item => item.content_type === 'announcement').length, icon: Newspaper },
  ]

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-300 pb-8">
        <div>
          <p className="section-label mb-3">Content management</p>
          <h1 className="page-title">Content dashboard</h1>
          <p className="page-sub">Create educational resources and send drafts for administrator review.</p>
        </div>
        <Link className="btn-primary inline-flex items-center gap-2" to="/content/items"><Plus size={16} /> Manage content</Link>
      </header>

      {error && <div role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}. Apply the educational content migration to enable content management.</div>}
      {loading ? <div className="flex justify-center py-16"><Spinner size="lg" /></div> : !error && (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {metrics.map(({ label, value, icon: Icon }) => (
              <div key={label} className="card flex items-center justify-between p-5">
                <div><p className="text-xs uppercase tracking-[0.12em] text-stone-500">{label}</p><p className="mt-3 text-2xl font-semibold text-ink">{value}</p></div>
                <div className="rounded-lg bg-orange-100 p-2 text-orange-700"><Icon size={18} /></div>
              </div>
            ))}
          </div>
          <section className="card">
            <h2 className="mb-4 font-semibold text-ink">Content areas</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['article', 'Educational articles'],
                ['study_resource', 'Study resources'],
                ['career_guidance', 'Career guidance'],
                ['funding_content', 'Funding content'],
                ['student_support', 'Student support'],
                ['announcement', 'Announcements'],
              ].map(([type, label]) => (
                <Link key={type} className="rounded border border-stone-200 p-4 text-sm hover:bg-stone-50" to={`/content/items?category=${type}`}>{label}</Link>
              ))}
              <Link className="rounded border border-stone-200 p-4 text-sm hover:bg-stone-50" to="/content/items?status=draft">Drafts</Link>
              <Link className="rounded border border-stone-200 p-4 text-sm hover:bg-stone-50" to="/content/items?status=pending_review">Submitted for review</Link>
            </div>
          </section>
          <section className="card">
            <h2 className="mb-3 font-semibold">Recent updates</h2>
            {items.length ? (
              <ul className="divide-y divide-stone-200">
                {items.slice(0, 5).map(item => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <Link className="font-medium underline" to={`/content/items?category=${item.content_type}`}>{item.title}</Link>
                    <span className="text-xs text-stone-500">{item.status.replaceAll('_', ' ')} · {new Date(item.updated_at).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-stone-500">No content has been created yet.</p>}
          </section>
        </>
      )}
    </div>
  )
}
