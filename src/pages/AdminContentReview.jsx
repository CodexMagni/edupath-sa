import { useCallback, useEffect, useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { getEducationalContent, reviewEducationalContent } from '../lib/contentApi'

export default function AdminContentReview() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [workingId, setWorkingId] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setItems(await getEducationalContent({ status: 'pending_review' }))
    } catch (loadError) {
      setError(loadError.message || 'Could not load content awaiting review.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function review(item, status) {
    setWorkingId(item.id)
    try {
      await reviewEducationalContent(item.id, status)
      toast.success(status === 'published' ? 'Content published.' : 'Content returned to draft.')
      await load()
    } catch (reviewError) {
      toast.error(reviewError.message || 'Could not update this content.')
    } finally {
      setWorkingId(null)
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>

  return (
    <div className="space-y-6">
      <header className="border-b border-stone-300 pb-5">
        <h1 className="page-title">Content approval</h1>
        <p className="page-sub">Review submissions before they are visible to learners.</p>
      </header>
      {error && <div role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}. Apply the educational content migration to enable content review.</div>}
      {!error && !items.length && <div className="card text-sm text-stone-500">There is no content waiting for approval.</div>}
      {!error && items.map(item => (
        <article className="card space-y-3" key={item.id}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-stone-500">{item.content_type.replaceAll('_', ' ')}</p>
              <h2 className="mt-1 text-lg font-semibold">{item.title}</h2>
              {item.summary && <p className="mt-1 text-sm text-stone-600">{item.summary}</p>}
            </div>
            <div className="flex gap-3">
              <button type="button" className="btn-primary inline-flex items-center gap-2" disabled={workingId === item.id} onClick={() => review(item, 'published')}><Check size={15} /> Publish</button>
              <button type="button" className="btn-secondary inline-flex items-center gap-2" disabled={workingId === item.id} onClick={() => review(item, 'draft')}><RotateCcw size={15} /> Return to draft</button>
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded bg-stone-50 p-4 text-sm">{item.body}</div>
          <p className="text-xs text-stone-500">Submitted {new Date(item.updated_at).toLocaleString()}</p>
        </article>
      ))}
    </div>
  )
}
