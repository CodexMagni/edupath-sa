import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle, HelpCircle, ListChecks, Plus, Send, Sparkles, Trash2, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import { api } from '../lib/api'
import { askFollowUpQuestion, explainMatches } from '../lib/ai'
import { getLearnerApsFromSubjects, matchCourses } from '../lib/courseMatchApi'
import { quickSummary } from '../lib/matchSummary'
import SubjectUploader from '../components/SubjectUploader'
import Spinner from '../components/Spinner'

const STATUS = {
  qualifies: { label: 'Qualifies', icon: CheckCircle, style: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  close: { label: 'Close', icon: AlertCircle, style: 'bg-amber-100 text-amber-800 border-amber-200' },
  not_eligible: { label: 'Not eligible', icon: XCircle, style: 'bg-stone-100 text-stone-600 border-stone-200' },
}

const FILTERS = [
  { key: 'eligible', label: 'Qualifies + Close' },
  { key: 'qualifies', label: 'Qualifies' },
  { key: 'close', label: 'Close' },
  { key: 'not_eligible', label: 'Not eligible' },
]

const MAX_EXPLAIN_BATCH = 5
const MAX_FOLLOW_UPS = 3

function subjectFact(item) {
  const mark = item.mark === null || item.mark === undefined ? 'not taken' : `${item.mark}%`
  const minimum = item.minimum === null || item.minimum === undefined ? 'pass' : `${item.minimum}%`
  return `${item.subject} ${mark} / ${minimum}`
}

export default function CourseMatcher() {
  const { user, profile } = useAuth()
  const { tr } = useI18n()
  const [subjects, setSubjects] = useState([{ subject: '', mark: '' }])
  const [matches, setMatches] = useState(null)
  const [loading, setLoading] = useState(false)
  const [matchError, setMatchError] = useState('')
  const [filter, setFilter] = useState('eligible')
  const [explanations, setExplanations] = useState({})
  const [explainingIds, setExplainingIds] = useState([])
  const explainBusy = useRef(false)
  const [followUp, setFollowUp] = useState('')
  const [followUpCount, setFollowUpCount] = useState(0)
  const [fuLoading, setFuLoading] = useState(false)
  const [fuAnswer, setFuAnswer] = useState('')

  useEffect(() => {
    if (!user) return
    api.get('/api/subjects')
      .then(data => {
        if (data?.length) setSubjects(data.map(d => ({ subject: d.subject, mark: d.mark })))
      })
      .catch(err => toast.error(`Could not load saved subjects: ${err.message}`))
  }, [user])

  function resetResults() {
    setMatches(null)
    setExplanations({})
    setFuAnswer('')
    setFollowUpCount(0)
  }

  function addSubject() { setSubjects(v => [...v, { subject: '', mark: '' }]) }
  function removeSubject(i) { setSubjects(v => v.filter((_, idx) => idx !== i)); resetResults() }
  function updateSubject(i, key, val) {
    setSubjects(v => v.map((s, idx) => idx === i ? { ...s, [key]: val } : s))
    resetResults()
  }

  function handleSubjectsExtracted(extracted) {
    setSubjects(current => {
      const merged = current.filter(s => s.subject && s.mark !== '')
      for (const ext of extracted) {
        const idx = merged.findIndex(s => s.subject === ext.subject)
        if (idx >= 0) merged[idx] = { subject: ext.subject, mark: String(ext.mark) }
        else merged.push({ subject: ext.subject, mark: String(ext.mark) })
      }
      return merged.length > 0 ? merged : [{ subject: '', mark: '' }]
    })
    resetResults()
  }

  // Rules-based matching: saves the marks, then runs match_courses() in the
  // database. No AI call is made here.
  async function handleMatchCourses() {
    if (loading) return
    const valid = subjects.filter(s => s.subject && s.mark !== '')
    if (valid.length < 2) { toast.error('Please add at least 2 subjects with marks'); return }
    if (valid.length > 20) { toast.error('Please enter no more than 20 subjects'); return }
    if (valid.some(s => !Number.isInteger(Number(s.mark)) || Number(s.mark) < 0 || Number(s.mark) > 100)) {
      toast.error('Subject marks must be whole numbers from 0 to 100')
      return
    }

    setLoading(true)
    setMatchError('')
    resetResults()
    try {
      await api.put('/api/subjects', { subjects: valid.map(s => ({ subject: s.subject, mark: parseInt(s.mark, 10) })) })
      const rows = await matchCourses()
      setMatches(rows)
      if (!rows.length) toast('No published courses yet. Check back soon.')
    } catch (err) {
      const message = err.message || 'Could not match courses. Please try again.'
      setMatchError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  // "Why does this fit me?": explains the tapped course together with up to 4
  // more unexplained eligible courses from the current list, in one request.
  async function handleExplain(courseId) {
    if (explainBusy.current) return
    const queue = visible.filter(m => m.status !== 'not_eligible' && !explanations[m.course_id])
    const batch = [courseId, ...queue.map(m => m.course_id).filter(id => id !== courseId)]
      .slice(0, MAX_EXPLAIN_BATCH)

    explainBusy.current = true
    setExplainingIds(batch)
    const byId = Object.fromEntries((matches || []).map(m => [m.course_id, m]))
    try {
      const result = await explainMatches(batch)
      const next = {}
      for (const item of result.explanations) next[item.course_id] = item
      for (const id of result.fallbackCourseIds) if (byId[id]) next[id] = quickSummary(byId[id])
      setExplanations(current => ({ ...current, ...next }))
      if (result.fallbackReason === 'quota') {
        toast('You have used today’s AI explanations. Showing a quick summary instead.')
      }
    } catch {
      // Network or function failure: the learner still gets an answer.
      const next = {}
      for (const id of batch) if (byId[id]) next[id] = quickSummary(byId[id])
      setExplanations(current => ({ ...current, ...next }))
    } finally {
      explainBusy.current = false
      setExplainingIds([])
    }
  }

  async function handleFollowUp(e) {
    e.preventDefault()
    if (!followUp.trim() || !matches || fuLoading || followUpCount >= MAX_FOLLOW_UPS) return
    setFuLoading(true)
    try {
      // Only the top matches' facts and the last answer are sent.
      const context = {
        top_matches: matches.filter(m => m.status !== 'not_eligible').slice(0, 5).map(m => ({
          name: m.course_name,
          institution: m.institution_name,
          status: m.status,
          aps: m.aps,
          aps_required: m.aps_required,
          subjects_short: m.subjects_short.map(subjectFact),
        })),
        last_answer: fuAnswer || null,
      }
      const answer = await askFollowUpQuestion({ question: followUp, context })
      setFuAnswer(answer)
      setFollowUp('')
      setFollowUpCount(count => count + 1)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setFuLoading(false)
    }
  }

  const counts = (matches || []).reduce((acc, m) => ({ ...acc, [m.status]: (acc[m.status] || 0) + 1 }), {})
  const visible = (matches || []).filter(m =>
    filter === 'eligible' ? m.status !== 'not_eligible' : m.status === filter)
  const aps = getLearnerApsFromSubjects(subjects.filter(s => s.subject && s.mark !== ''))
  const preferences = [
    ...(profile?.preferred_provinces?.length ? profile.preferred_provinces : profile?.province ? [profile.province] : []),
    ...(profile?.preferred_qualifications || []),
    ...(profile?.preferred_study_modes || []),
  ]
  const interests = [profile?.career_interests, profile?.study_fields].filter(Boolean).join(', ')

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">{tr('ai_advisor')}</p>
        <h1 className="page-title">{tr('course_match')}</h1>
        <p className="page-sub">
          Your marks are checked against admin-verified courses using fixed rules. Tap “Why does this fit me?” for a short explanation.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* ── Input panel ─────────────────────────────────────────── */}
        <div className="lg:col-span-1 space-y-5">
          <div>
            <h2 className="font-semibold text-sm uppercase tracking-widest mb-3">Auto-fill from Report Card</h2>
            <SubjectUploader onSubjectsExtracted={handleSubjectsExtracted} />
            <p className="text-2xs text-stone-400 mt-2 text-center">— or enter marks manually below —</p>
          </div>

          <div>
            <h2 className="font-semibold text-sm uppercase tracking-widest mb-4">{tr('subjects_marks')}</h2>
            <div className="border border-stone-300 divide-y divide-stone-300">
              {subjects.map((s, i) => (
                <div key={i} className="flex gap-2 px-3 py-2.5 bg-stone-100 items-center">
                  <select
                    className="input text-sm flex-1 border-0 bg-transparent p-0 focus:ring-0"
                    value={s.subject}
                    aria-label={`Subject ${i + 1}`}
                    onChange={e => updateSubject(i, 'subject', e.target.value)}
                  >
                    <option value="">Select subject…</option>
                    {SA_SUBJECTS.map(sub => <option key={sub}>{sub}</option>)}
                  </select>
                  <input
                    type="number" min="0" max="100"
                    className="input text-sm w-16 text-center border-0 bg-stone-200 p-1"
                    placeholder="%"
                    aria-label={`Mark for subject ${i + 1}`}
                    value={s.mark}
                    onChange={e => updateSubject(i, 'mark', e.target.value)}
                  />
                  {subjects.length > 1 && (
                    <button onClick={() => removeSubject(i)} aria-label="Remove subject" className="text-stone-400 hover:text-ink p-1 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button onClick={addSubject} className="btn-secondary text-xs py-2 mt-px w-full flex items-center justify-center gap-2">
              <Plus size={13} /> {tr('add_subject')}
            </button>
          </div>

          <div className="border border-stone-300 bg-stone-100 p-4 space-y-2">
            <div className="section-label">Used for ordering</div>
            <p className="text-xs text-stone-600">
              <strong>Interests:</strong> {interests || 'none set'}
            </p>
            <p className="text-xs text-stone-600">
              <strong>Preferences:</strong> {preferences.length ? preferences.join(' · ') : 'none set'}
            </p>
            <Link to="/academic-profile" className="text-xs underline">Edit in your Academic Profile</Link>
          </div>

          <div className="border border-stone-300 bg-stone-100 p-4">
            <div className="section-label mb-3">Indicative APS from your marks</div>
            {aps?.subjects?.length > 0 ? (
              <>
                <div className="space-y-2">
                  {aps.variants.map(variant => (
                    <div key={variant.key} className="flex items-center justify-between text-xs">
                      <span className="text-stone-600">{variant.label}</span>
                      <strong>{variant.score}</strong>
                    </div>
                  ))}
                </div>
                <p className="text-2xs text-stone-500 mt-3">
                  Matching uses “Best 6 + half Life Orientation”. Institutions calculate APS differently.
                </p>
              </>
            ) : (
              <p className="text-xs text-stone-500">Enter subject marks to see your APS estimates.</p>
            )}
          </div>

          <button onClick={handleMatchCourses} disabled={loading} className="btn-glow w-full flex items-center justify-center gap-2 py-3">
            {loading ? <><Spinner size="sm" /> Matching courses…</> : <><ListChecks size={18} /> Find my matches</>}
          </button>

          {matchError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="text-rose-600 flex-shrink-0 mt-0.5" size={18} />
              <div>
                <p className="text-sm font-medium text-rose-800">Matching failed</p>
                <p className="text-sm text-rose-600 mt-1">{matchError}</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Results panel ─────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">
          {!matches ? (
            <div className="card-night p-12 text-center">
              <ListChecks size={56} className="mx-auto mb-4 text-snow/80" />
              <h3 className="text-2xl font-extrabold tracking-tighter">Course matching ready</h3>
              <p className="text-snow/80 mt-2 max-w-md mx-auto">
                Add your marks and tap “Find my matches”. Every course comes from EduPath’s admin-verified South African catalogue.
              </p>
            </div>
          ) : (
            <>
              <div className="card-night">
                <h2 className="text-2xl font-extrabold tracking-tighter">Your matches</h2>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[['Qualify', counts.qualifies], ['Close', counts.close], ['Not eligible', counts.not_eligible]].map(([label, value]) => (
                    <div key={label} className="glass px-3 py-2">
                      <p className="text-2xl font-extrabold">{value || 0}</p>
                      <p className="text-xs font-semibold text-snow/80">{label}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-4" role="tablist">
                  {FILTERS.map(item => (
                    <button
                      key={item.key}
                      role="tab"
                      aria-selected={filter === item.key}
                      onClick={() => setFilter(item.key)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors ${filter === item.key ? 'bg-snow text-[#0b0b0c] border-snow' : 'bg-transparent text-snow border-snow/30 hover:bg-snow/10'}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="text-2xs text-snow/75 mt-3">
                  Indicative only. Always confirm requirements and dates on the institution’s official page. A match is not an offer of admission.
                </p>
              </div>

              {visible.length === 0 && (
                <div className="bg-white rounded-xl border border-stone-200 p-8 text-center text-sm text-stone-500">
                  No courses in this group.
                </div>
              )}

              <div className="space-y-4">
                {visible.map(match => {
                  const status = STATUS[match.status] || STATUS.not_eligible
                  const StatusIcon = status.icon
                  const explanation = explanations[match.course_id]
                  const explaining = explainingIds.includes(match.course_id)
                  return (
                    <article key={match.course_id} className="card rounded-[1.75rem]">
                      <div className="flex items-start gap-4">
                        {match.score !== null && (
                          <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-sunset-deep flex items-center justify-center font-extrabold text-white shadow-glow" title="Match score out of 100">
                            {match.score}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${status.style}`}>
                              <StatusIcon size={12} className="mr-1.5" /> {status.label}
                            </span>
                            <h3 className="text-lg font-extrabold tracking-tight text-ink">{match.course_name}</h3>
                          </div>
                          <p className="text-sm text-stone-600 mb-3">
                            {match.institution_name} · {match.qualification_type}
                            {match.province ? ` · ${match.province}` : ''}
                            {match.study_mode ? ` · ${match.study_mode}` : ''}
                          </p>

                          <div className="flex flex-wrap gap-1.5 mb-3">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${match.aps_required === null || match.aps >= match.aps_required ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                              APS {match.aps}{match.aps_required !== null ? ` / ${match.aps_required}` : ' (no minimum listed)'}
                            </span>
                            {match.subjects_met.map(item => (
                              <span key={`met-${item.subject}`} className="px-2 py-1 rounded text-xs font-medium bg-emerald-50 text-emerald-700">
                                ✓ {subjectFact(item)}
                              </span>
                            ))}
                            {match.subjects_short.map(item => (
                              <span key={`short-${item.subject}`} className="px-2 py-1 rounded text-xs font-medium bg-amber-50 text-amber-800">
                                ✗ {subjectFact(item)}
                              </span>
                            ))}
                          </div>

                          {match.summary_plain && <p className="text-sm text-stone-700 mb-3">{match.summary_plain}</p>}

                          {explanation && (
                            <div className={`mb-3 p-4 rounded-lg border ${explanation.source === 'quick' ? 'bg-stone-50 border-stone-200' : 'bg-blue-50 border-blue-100'}`}>
                              <p className="text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                {explanation.source === 'quick' ? <ListChecks size={13} /> : <Sparkles size={13} />}
                                {explanation.source === 'quick' ? 'Quick summary' : 'AI explanation'}
                              </p>
                              <p className="text-sm text-stone-800">{explanation.fit}</p>
                              {explanation.strengths?.length > 0 && (
                                <ul className="mt-2 space-y-1">
                                  {explanation.strengths.map(item => (
                                    <li key={item} className="text-sm text-stone-700 flex items-start gap-2">
                                      <CheckCircle size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" /> {item}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {explanation.watch_out && (
                                <p className="text-sm text-stone-700 mt-2 flex items-start gap-2">
                                  <AlertCircle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" /> {explanation.watch_out}
                                </p>
                              )}
                              {explanation.next_step && <p className="text-sm text-stone-700 mt-2"><strong>Next step:</strong> {explanation.next_step}</p>}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-stone-100">
                            <Link to={`/courses/${match.course_id}`} className="btn-secondary text-xs py-2 px-4">
                              View course details
                            </Link>
                            {match.status !== 'not_eligible' && !explanation && (
                              <button
                                onClick={() => handleExplain(match.course_id)}
                                disabled={explainingIds.length > 0}
                                className="text-stone-700 hover:text-ink flex items-center gap-1.5 text-sm disabled:opacity-50"
                              >
                                {explaining ? <Spinner size="sm" /> : <HelpCircle size={16} />}
                                Why does this fit me?
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>

              <div className="bg-white rounded-xl border border-stone-200 p-6">
                <h3 className="font-serif text-lg font-semibold text-stone-900 mb-1">Have a question?</h3>
                <p className="text-xs text-stone-500 mb-4">
                  Uses your top matches only. {Math.max(0, MAX_FOLLOW_UPS - followUpCount)} of {MAX_FOLLOW_UPS} questions left for this set of matches.
                </p>
                <form onSubmit={handleFollowUp} className="space-y-3">
                  <textarea
                    className="input w-full"
                    rows={3}
                    maxLength={1000}
                    placeholder="Ask about your matches…"
                    value={followUp}
                    onChange={e => setFollowUp(e.target.value)}
                    disabled={followUpCount >= MAX_FOLLOW_UPS}
                  />
                  <button
                    type="submit"
                    disabled={fuLoading || !followUp.trim() || followUpCount >= MAX_FOLLOW_UPS}
                    className="btn-primary flex items-center gap-2 px-6"
                  >
                    {fuLoading ? <Spinner size="sm" /> : <Send size={16} />} Ask AI
                  </button>
                </form>
                {fuAnswer && (
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-100 rounded-lg flex items-start gap-3">
                    <Sparkles className="text-blue-600 flex-shrink-0 mt-0.5" size={18} />
                    <p className="text-sm text-blue-900 leading-relaxed">{fuAnswer}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const SA_SUBJECTS = [
  'Mathematics', 'Mathematical Literacy', 'Physical Sciences', 'Life Sciences',
  'Geography', 'History', 'Accounting', 'Business Studies', 'Economics',
  'English Home Language', 'English First Additional Language',
  'Afrikaans Home Language', 'Afrikaans First Additional Language',
  'Zulu Home Language', 'Zulu First Additional Language',
  'Sotho Home Language', 'Sotho First Additional Language',
  'Xhosa Home Language', 'Xhosa First Additional Language',
  'Sepedi Home Language', 'Sepedi First Additional Language',
  'Setswana Home Language', 'Setswana First Additional Language',
  'Siswati Home Language', 'Siswati First Additional Language',
  'Tshivenda Home Language', 'Tshivenda First Additional Language',
  'itsonga Home Language', 'itsonga First Additional Language',
  'Ndebele Home Language', 'Ndebele First Additional Language',
  'Computer Applications Technology', 'Information Technology',
  'Engineering Graphics & Design', 'Civil Technology', 'Electrical Technology',
  'Mechanical Technology', 'Consumer Studies', 'Hospitality Studies',
  'Tourism', 'Agricultural Sciences', 'Visual Arts', 'Music', 'Dramatic Arts',
  'Life Orientation',
]
