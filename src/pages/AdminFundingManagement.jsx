import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Plus, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  createFundingOpportunity,
  deleteFundingOpportunity,
  getFundingOpportunities,
  updateFundingOpportunity,
  verifyFundingOpportunity,
} from '../lib/fundingApi'
import Spinner from '../components/Spinner'
import { checkFundingStatus } from '../lib/ai'

const STATUS_LABEL = {
  open: 'Open',
  closing_soon: 'Closing soon',
  closed: 'Closed',
  not_open_yet: 'Not open yet',
  unknown: 'Dates not confirmed',
}

const EMPTY_FORM = {
  provider: '',
  opportunity_name: '',
  description: '',
  eligibility: '',
  study_fields: '',
  qualification_req: '',
  min_funding_amount: '',
  max_funding_amount: '',
  opening_date: '',
  closing_date: '',
  official_url: '',
}

function toPayload(form) {
  if (form.opening_date && form.closing_date && form.closing_date < form.opening_date) {
    throw new Error('The closing date must be on or after the opening date.')
  }
  if (form.min_funding_amount && form.max_funding_amount && Number(form.max_funding_amount) < Number(form.min_funding_amount)) {
    throw new Error('The maximum amount must be greater than or equal to the minimum amount.')
  }
  if (form.official_url) {
    const url = new URL(form.official_url)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('The official link must use http or https.')
  }
  return {
    provider: form.provider.trim(),
    opportunity_name: form.opportunity_name.trim(),
    description: form.description.trim() || null,
    eligibility: form.eligibility.trim() || null,
    study_fields: form.study_fields.split(',').map(field => field.trim()).filter(Boolean),
    qualification_req: form.qualification_req.trim() || null,
    min_funding_amount: form.min_funding_amount ? Number(form.min_funding_amount) : null,
    max_funding_amount: form.max_funding_amount ? Number(form.max_funding_amount) : null,
    opening_date: form.opening_date || null,
    closing_date: form.closing_date || null,
    official_url: form.official_url || null,
  }
}

export default function AdminFundingManagement() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [checkingId, setCheckingId] = useState(null)
  // Google's search suggestions from the last grounded check; must be shown with it.
  const [lastCheck, setLastCheck] = useState(null)

  const loadItems = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getFundingOpportunities({ page: 1, limit: 500 })
      setItems(result.data)
    } catch (error) {
      toast.error(error.message || 'Could not load funding opportunities.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadItems() }, [loadItems])

  function startEdit(item) {
    setEditingId(item.id)
    setForm({
      ...EMPTY_FORM,
      ...item,
      study_fields: Array.isArray(item.study_fields) ? item.study_fields.join(', ') : item.study_fields || '',
      min_funding_amount: item.min_funding_amount ?? '',
      max_funding_amount: item.max_funding_amount ?? '',
      opening_date: item.opening_date || '',
      closing_date: item.closing_date || '',
    })
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = toPayload(form)
      if (editingId) {
        await updateFundingOpportunity(editingId, payload)
        toast.success('Funding opportunity updated.')
      } else {
        await createFundingOpportunity(payload)
        toast.success('Funding opportunity added as pending verification.')
      }
      resetForm()
      await loadItems()
    } catch (error) {
      toast.error(error.message || 'Could not save funding opportunity.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleVerification(item) {
    try {
      await verifyFundingOpportunity(item.id, item.verification_status !== 'verified')
      toast.success(item.verification_status === 'verified' ? 'Funding opportunity marked unverified.' : 'Funding opportunity verified.')
      await loadItems()
    } catch (error) {
      toast.error(error.message || 'Could not update verification status.')
    }
  }

  // Grounded "Check now" (Google Search). Admin-only and capped by the
  // funding-status quota. Saves last_checked_at and last_check_result.
  async function checkNow(item) {
    if (checkingId) return
    setCheckingId(item.id)
    try {
      const check = await checkFundingStatus([item.id])
      setLastCheck({ name: item.opportunity_name, ...check })
      toast.success('Check complete. Review the result before changing dates.')
      await loadItems()
    } catch (error) {
      toast.error(error.message || 'Could not check this funding opportunity.')
    } finally {
      setCheckingId(null)
    }
  }

  async function applyClosingDate(item) {
    const date = item.last_check_result?.closing_date
    if (!date || !window.confirm(`Set the closing date of “${item.opportunity_name}” to ${date}?`)) return
    try {
      await updateFundingOpportunity(item.id, { closing_date: date })
      toast.success('Closing date updated.')
      await loadItems()
    } catch (error) {
      toast.error(error.message || 'Could not update the closing date.')
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete “${item.opportunity_name}”?`)) return
    try {
      await deleteFundingOpportunity(item.id)
      toast.success('Funding opportunity deleted.')
      await loadItems()
    } catch (error) {
      toast.error(error.message || 'Could not delete funding opportunity.')
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>

  return (
    <div className="space-y-6">
      <header className="border-b border-stone-300 pb-5">
        <h1 className="page-title">Funding management</h1>
        <p className="page-sub">Add, update, and verify bursary and scholarship information.</p>
      </header>

      <form className="card grid gap-4 md:grid-cols-2" onSubmit={submit}>
        <h2 className="md:col-span-2 font-semibold">{editingId ? 'Edit funding opportunity' : 'Add funding opportunity'}</h2>
        {[
          ['provider', 'Provider', 'text', true],
          ['opportunity_name', 'Opportunity name', 'text', true],
          ['qualification_req', 'Qualification requirements', 'text', false],
          ['study_fields', 'Study fields (comma separated)', 'text', false],
          ['min_funding_amount', 'Minimum amount (R)', 'number', false],
          ['max_funding_amount', 'Maximum amount (R)', 'number', false],
          ['opening_date', 'Opening date', 'date', false],
          ['closing_date', 'Closing date', 'date', false],
          ['official_url', 'Official URL', 'url', false],
        ].map(([name, label, type, required]) => (
          <label className="block" key={name}>
            <span className="label">{label}{required ? ' *' : ''}</span>
            <input className="input" type={type} required={required} min={type === 'number' ? '0' : undefined} value={form[name] ?? ''} onChange={event => setForm(current => ({ ...current, [name]: event.target.value }))} />
          </label>
        ))}
        <label className="block md:col-span-2">
          <span className="label">Description</span>
          <textarea className="input" rows="3" maxLength="4000" value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} />
        </label>
        <label className="block md:col-span-2">
          <span className="label">Eligibility</span>
          <textarea className="input" rows="2" maxLength="2000" value={form.eligibility} onChange={event => setForm(current => ({ ...current, eligibility: event.target.value }))} />
        </label>
        <div className="md:col-span-2 flex gap-3">
          <button className="btn-primary inline-flex items-center gap-2" type="submit" disabled={saving}><Plus size={16} />{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add opportunity'}</button>
          {editingId && <button className="btn-secondary" type="button" onClick={resetForm}>Cancel edit</button>}
        </div>
      </form>

      {lastCheck && (
        <section className="card space-y-2">
          <h2 className="font-semibold">Last search check: {lastCheck.name}</h2>
          <p className="text-xs text-stone-500">
            Results come from Google Search and may be wrong. Confirm on the official page before changing a record.
          </p>
          {lastCheck.sources.length > 0 && (
            <ul className="space-y-1">
              {lastCheck.sources.map(source => (
                <li key={source.url}>
                  <a className="inline-flex items-center gap-1 text-xs underline" href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title} <ExternalLink size={12} />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {lastCheck.search_suggestions_html && (
            // Required by Google's terms for Search-grounded answers. Sandboxed so
            // Google-provided HTML never runs in the app's own origin.
            <iframe
              title="Google Search suggestions"
              sandbox="allow-popups allow-popups-to-escape-sandbox"
              srcDoc={`<base target="_blank">${lastCheck.search_suggestions_html}`}
              className="h-16 w-full border-0"
            />
          )}
        </section>
      )}

      <section className="card">
        <h2 className="mb-4 font-semibold">Funding records ({items.length})</h2>
        {!items.length ? <p className="text-sm text-stone-500">No funding records found.</p> : (
          <ul className="divide-y divide-stone-200">
            {items.map(item => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-medium">{item.opportunity_name}</p>
                  <p className="text-xs text-stone-500">
                    {item.provider} · {item.verification_status} · {STATUS_LABEL[item.application_status] || 'Status unavailable'}
                    {' · '}Last checked {item.last_checked_at || item.last_verified
                      ? new Date(item.last_checked_at || item.last_verified).toLocaleDateString()
                      : 'never'}
                  </p>
                  {item.last_check_result && (
                    <p className="mt-1 text-xs text-stone-600">
                      Search check: {item.last_check_result.status}
                      {item.last_check_result.closing_date && `, closes ${item.last_check_result.closing_date}`}
                      {item.last_check_result.note && ` – ${item.last_check_result.note}`}
                      {item.last_check_result.closing_date && item.last_check_result.closing_date !== item.closing_date && (
                        <button type="button" className="ml-2 underline" onClick={() => applyClosingDate(item)}>Use this date</button>
                      )}
                    </p>
                  )}
                  {item.official_url && <a className="mt-1 inline-flex items-center gap-1 text-xs underline" href={item.official_url} target="_blank" rel="noreferrer">Official link <ExternalLink size={12} /></a>}
                </div>
                <div className="flex gap-3 text-sm">
                  <button type="button" className="inline-flex items-center gap-1 underline disabled:opacity-50" disabled={Boolean(checkingId)} onClick={() => checkNow(item)}>
                    {checkingId === item.id ? <Spinner size="sm" /> : <Search size={14} />}Check now
                  </button>
                  <button type="button" className="underline" onClick={() => startEdit(item)}>Edit</button>
                  <button type="button" className="underline" onClick={() => toggleVerification(item)}>{item.verification_status === 'verified' ? 'Unverify' : 'Verify'}</button>
                  <button type="button" className="inline-flex items-center gap-1 text-red-700 underline" onClick={() => remove(item)}><Trash2 size={14} />Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
