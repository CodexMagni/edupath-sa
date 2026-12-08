import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Send, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import {
  createEducationalContent,
  deleteEducationalContent,
  getEducationalContent,
  submitEducationalContent,
  updateEducationalContent,
} from '../lib/contentApi'

const TYPES = [
  ['article', 'Educational article'],
  ['study_resource', 'Study resource'],
  ['career_guidance', 'Career guidance'],
  ['funding_content', 'Funding content'],
  ['student_support', 'Student support'],
  ['announcement', 'Announcement'],
]

const EMPTY_FORM = { title: '', summary: '', body: '', content_type: 'article' }

export default function ContentItems() {
  const [searchParams] = useSearchParams()
  const contentType = searchParams.get('category') || ''
  const statusFilter = searchParams.get('status') || ''
  const [items, setItems] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadItems = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setItems(await getEducationalContent({ contentType, status: statusFilter }))
    } catch (loadError) {
      setError(loadError.message || 'Could not load content.')
    } finally {
      setLoading(false)
    }
  }, [contentType, statusFilter])

  useEffect(() => { loadItems() }, [loadItems])

  function editItem(item) {
    setForm({
      title: item.title,
      summary: item.summary || '',
      body: item.body,
      content_type: item.content_type,
    })
    setEditingId(item.id)
    setFormOpen(true)
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setFormOpen(false)
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        summary: form.summary.trim() || null,
        body: form.body.trim(),
        content_type: form.content_type,
      }
      if (editingId) {
        await updateEducationalContent(editingId, payload)
        toast.success('Content saved.')
      } else {
        await createEducationalContent(payload)
        toast.success('Draft created.')
      }
      resetForm()
      await loadItems()
    } catch (saveError) {
      toast.error(saveError.message || 'Could not save content.')
    } finally {
      setSaving(false)
    }
  }

  async function submitForReview(item) {
    try {
      await submitEducationalContent(item.id)
      toast.success('Submitted for administrator review.')
      await loadItems()
    } catch (submitError) {
      toast.error(submitError.message || 'Could not submit this content.')
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete “${item.title}”?`)) return
    try {
      await deleteEducationalContent(item.id)
      toast.success('Draft deleted.')
      await loadItems()
    } catch (deleteError) {
      toast.error(deleteError.message || 'Could not delete this content.')
    }
  }

  const title = statusFilter
    ? `${statusFilter.replaceAll('_', ' ')} content`
    : contentType
      ? TYPES.find(([value]) => value === contentType)?.[1] || 'Educational content'
      : 'Educational content'

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-300 pb-5">
        <div>
          <p className="section-label mb-2">Content management</p>
          <h1 className="page-title">{title}</h1>
          <p className="page-sub">Create and edit drafts. An administrator must review and publish submitted content.</p>
        </div>
        <button className="btn-primary inline-flex items-center gap-2" onClick={() => { resetForm(); setFormOpen(true) }}><Plus size={16} /> New content</button>
      </header>

      {formOpen && (
        <form className="card grid gap-4 md:grid-cols-2" onSubmit={save}>
          <h2 className="md:col-span-2 font-semibold">{editingId ? 'Edit content' : 'Create content draft'}</h2>
          <label className="block">
            <span className="label">Title *</span>
            <input className="input" required maxLength={200} value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} />
          </label>
          <label className="block">
            <span className="label">Content type *</span>
            <select className="input" value={form.content_type} onChange={event => setForm(current => ({ ...current, content_type: event.target.value }))}>{TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </label>
          <label className="block md:col-span-2">
            <span className="label">Summary</span>
            <textarea className="input" rows="2" maxLength={500} value={form.summary} onChange={event => setForm(current => ({ ...current, summary: event.target.value }))} />
          </label>
          <label className="block md:col-span-2">
            <span className="label">Content *</span>
            <textarea className="input" rows="10" required value={form.body} onChange={event => setForm(current => ({ ...current, body: event.target.value }))} />
          </label>
          <div className="md:col-span-2 flex gap-3">
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Save draft'}</button>
            <button type="button" className="btn-secondary" onClick={resetForm}>Cancel</button>
          </div>
        </form>
      )}

      {error && <div role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}. Apply the educational content migration to enable content management.</div>}
      {loading ? <div className="flex justify-center py-12"><Spinner size="lg" /></div> : !error && !items.length ? (
        <div className="card text-sm text-stone-500">No content matches this view yet.</div>
      ) : !error && (
        <section className="space-y-3">
          {items.map(item => (
            <article key={item.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="mb-1 text-xs uppercase tracking-wider text-stone-500">{item.content_type.replaceAll('_', ' ')} · {item.status.replaceAll('_', ' ')}</p>
                  <h2 className="font-semibold">{item.title}</h2>
                  {item.summary && <p className="mt-1 text-sm text-stone-600">{item.summary}</p>}
                  <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-stone-500">{item.body}</p>
                </div>
                {item.status !== 'published' && item.status !== 'archived' && (
                  <div className="flex shrink-0 flex-wrap gap-3 text-sm">
                    <button className="underline" onClick={() => editItem(item)}>Edit</button>
                    {item.status === 'draft' && <button className="inline-flex items-center gap-1 underline" onClick={() => submitForReview(item)}><Send size={14} /> Submit</button>}
                    {item.status === 'draft' && <button className="inline-flex items-center gap-1 text-red-700 underline" onClick={() => remove(item)}><Trash2 size={14} /> Delete</button>}
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>
      )}
      <Link to="/content" className="inline-flex text-sm underline">Back to content dashboard</Link>
    </div>
  )
}
