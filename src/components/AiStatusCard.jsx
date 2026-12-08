import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, AlertTriangle, RefreshCw, Sparkles } from 'lucide-react'
import { checkAiHealth } from '../lib/ai'

// Admin-only view of the AI connection. The health check reads model metadata only,
// so it generates no text and uses no Gemini quota.
export default function AiStatusCard() {
  const [state, setState] = useState({ loading: true, data: null, error: '' })

  const run = useCallback(async () => {
    setState(current => ({ ...current, loading: true, error: '' }))
    try {
      setState({ loading: false, data: await checkAiHealth(), error: '' })
    } catch (error) {
      setState({ loading: false, data: null, error: error.message || 'The AI function could not be reached.' })
    }
  }, [])

  useEffect(() => { run() }, [run])

  const { loading, data, error } = state
  const geminiModels = data?.geminiConfigured && data?.models ? [data.models.research, data.models.fast] : []
  const claudeModels = data?.claudeConfigured && data?.models?.claude ? [data.models.claude] : []
  const missing = [...geminiModels, ...claudeModels].filter(model => model && !model.available)
  const connected = [
    data?.geminiConfigured && data.models?.research?.available && `Gemini: ${data.models.research.model} · ${data.models.fast.model}`,
    data?.claudeConfigured && data.models?.claude?.available && `Claude: ${data.models.claude.model}`,
  ].filter(Boolean)

  let tone = 'border-stone-200 bg-white'
  let title = 'Checking AI connection…'
  let detail = ''
  if (!loading && error) {
    tone = 'border-red-200 bg-red-50'
    title = 'AI unavailable'
    detail = `${error} If the AI function has not been deployed yet, run npm run ai:setup on the developer machine.`
  } else if (!loading && data && !data.geminiConfigured && !data.claudeConfigured) {
    tone = 'border-amber-200 bg-amber-50'
    title = 'AI not set up'
    detail = 'No Gemini or Claude key is configured. Set GEMINI_API_KEY or ANTHROPIC_API_KEY as Supabase Edge Function secrets.'
  } else if (!loading && data && !data.ok && missing.length) {
    tone = 'border-amber-200 bg-amber-50'
    title = 'AI model unavailable'
    detail = `Not available to this key: ${missing.map(model => model.model || '(not set)').join(', ')}. Run npm run ai:setup to choose another model.`
  } else if (!loading && data?.ok) {
    tone = 'border-emerald-200 bg-emerald-50'
    title = 'AI connected'
    detail = connected.join(' — ') + (data.primary ? ` (tried first: ${data.primary})` : '')
    if (missing.length) detail += `. Unavailable: ${missing.map(model => model.model || '(not set)').join(', ')}`
  }

  // Admin-only usage against the daily caps in app_settings.ai_limits.
  const usage = data?.usage
  const usageRows = usage?.limits?.global_daily
    ? Object.entries(usage.limits.global_daily).map(([action, cap]) => ({
        action,
        cap: Number(cap),
        used: Number(usage.used?.[action] || 0),
        enabled: usage.limits.enabled?.[action] !== false,
      }))
    : []

  const Icon = loading ? Sparkles : data?.ok ? CheckCircle2 : AlertTriangle

  return (
    <section className={`flex items-start gap-4 rounded-xl border p-5 ${tone}`} aria-live="polite">
      <Icon size={22} className={`mt-0.5 flex-shrink-0 ${data?.ok ? 'text-emerald-600' : loading ? 'text-stone-400' : 'text-amber-600'}`} />
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold">{title}</h3>
        {detail && <p className="mt-1 break-words text-xs text-stone-600">{detail}</p>}
        {usageRows.length > 0 && (
          <div className="mt-3">
            <p className="text-2xs font-semibold uppercase tracking-wider text-stone-500">
              Today’s AI requests (resets 02:00 SAST) · {data.usage.learners} learner{data.usage.learners === 1 ? '' : 's'}
            </p>
            <ul className="mt-1 grid gap-x-6 gap-y-0.5 text-xs text-stone-700 sm:grid-cols-2">
              {usageRows.map(row => (
                <li key={row.action} className={row.used >= row.cap ? 'font-semibold text-red-700' : ''}>
                  {row.action}: {row.used} / {row.cap}{row.enabled ? '' : ' (off)'}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-1 text-2xs text-stone-500">Learner features that don’t use AI keep working even when AI is unavailable.</p>
      </div>
      <button
        type="button"
        onClick={run}
        disabled={loading}
        className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
      >
        <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Check again
      </button>
    </section>
  )
}
