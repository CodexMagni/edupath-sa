import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Building2, ChevronDown, ChevronUp, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import {
  getCourseLinks,
  getCourseRequirements,
  getCourses,
  getCoursesNeedingRecheck,
  getInstitutions,
  publishCourse,
  verifyInstitution,
} from '../lib/adminApi'

const TABS = [
  { key: 'pending', label: 'Awaiting verification' },
  { key: 'recheck', label: 'Needs re-check' },
]

// Review panel for one course: the admin opens the official page and ticks the
// APS and every requirement before Publish is enabled.
function CourseReview({ course, mode, onDone }) {
  const [details, setDetails] = useState(null)
  const [ticked, setTicked] = useState({})
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([getCourseRequirements(course.id), getCourseLinks(course.id)])
      .then(([requirements, links]) => { if (active) setDetails({ requirements, links }) })
      .catch(error => toast.error(error.message || 'Could not load course details.'))
    return () => { active = false }
  }, [course.id])

  if (!details) return <div className="py-4"><Spinner size="sm" /></div>

  const officialLink = details.links.find(link => link.link_type === 'COURSE_INFORMATION')
    || details.links.find(link => link.link_type === 'ADMISSION_REQUIREMENTS')
    || details.links[0]
  const checks = [
    { key: 'link', label: officialLink ? 'I opened the official course page and compared it with this record' : 'No official link yet – add one before publishing' },
    ...(course.minimum_aps !== null && course.minimum_aps !== undefined
      ? [{ key: 'aps', label: `Minimum APS ${course.minimum_aps} matches the official page` }]
      : [{ key: 'aps', label: 'The official page lists no minimum APS (none recorded here)' }]),
    ...details.requirements.map(requirement => ({
      key: requirement.id,
      label: `${requirement.subject_name}${requirement.minimum_percentage !== null ? ` ≥ ${requirement.minimum_percentage}%` : ' (pass)'}${requirement.accepted_alternatives ? ` – also accepts ${requirement.accepted_alternatives}` : ''}${requirement.is_compulsory === false ? ' (optional)' : ''}`,
    })),
  ]
  const allTicked = Boolean(officialLink) && checks.every(check => ticked[check.key])

  async function publish() {
    setSaving(true)
    try {
      await publishCourse(course.id, { sourceUrl: officialLink?.url || null, notes: notes.trim() || null })
      toast.success(mode === 'recheck' ? 'Re-check recorded.' : 'Course verified and published.')
      onDone()
    } catch (error) {
      toast.error(error.message || 'Could not publish this course.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-4">
      {officialLink && (
        <a className="inline-flex items-center gap-1 text-sm underline" href={officialLink.url} target="_blank" rel="noreferrer">
          Open official page <ExternalLink size={13} />
        </a>
      )}
      {details.requirements.length === 0 && (
        <p className="text-xs text-amber-700">No subject requirements recorded. Add them in the course form if the official page lists any.</p>
      )}
      <ul className="space-y-2">
        {checks.map(check => (
          <li key={check.key}>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                disabled={check.key === 'link' && !officialLink}
                checked={Boolean(ticked[check.key])}
                onChange={event => setTicked(current => ({ ...current, [check.key]: event.target.checked }))}
              />
              <span>{check.label}</span>
            </label>
          </li>
        ))}
      </ul>
      <textarea className="input text-sm" rows={2} maxLength={500} placeholder="Notes (optional)" value={notes} onChange={event => setNotes(event.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary inline-flex items-center gap-2" disabled={!allTicked || saving} onClick={publish}>
          <ShieldCheck size={16} /> {saving ? 'Saving…' : mode === 'recheck' ? 'Confirm re-check' : 'Verify and publish'}
        </button>
        <Link className="text-xs underline" to={`/admin/courses/${course.id}/edit`}>Edit course</Link>
        {!allTicked && <span className="text-xs text-stone-500">Tick every item to enable.</span>}
      </div>
    </div>
  )
}

export default function AdminVerificationQueue() {
  const [tab, setTab] = useState('pending')
  const [institutions, setInstitutions] = useState([])
  const [courses, setCourses] = useState([])
  const [recheck, setRecheck] = useState([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState(null)
  const [openId, setOpenId] = useState(null)

  const loadQueue = useCallback(async () => {
    setLoading(true)
    setOpenId(null)
    try {
      const [institutionResults, courseResults, recheckResults] = await Promise.all([
        Promise.all([
          getInstitutions({ status: 'unverified', page: 1, limit: 500 }),
          getInstitutions({ status: 'under_review', page: 1, limit: 500 }),
        ]),
        Promise.all([
          getCourses({ status: 'unverified', page: 1, limit: 500 }),
          getCourses({ status: 'under_review', page: 1, limit: 500 }),
        ]),
        getCoursesNeedingRecheck(12),
      ])
      setInstitutions(institutionResults.flatMap(result => result.data))
      setCourses(courseResults.flatMap(result => result.data))
      setRecheck(recheckResults)
    } catch (error) {
      toast.error(error.message || 'Could not load the verification queue.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadQueue() }, [loadQueue])

  async function approveInstitution(id) {
    setProcessingId(id)
    try {
      await verifyInstitution(id, true)
      toast.success('Institution verified.')
      await loadQueue()
    } catch (error) {
      toast.error(error.message || 'Could not verify this institution.')
    } finally {
      setProcessingId(null)
    }
  }

  function courseList(items, mode) {
    if (!items.length) {
      return <p className="text-sm text-stone-500">{mode === 'recheck' ? 'No published courses need a re-check.' : 'No courses are awaiting verification.'}</p>
    }
    return (
      <ul className="divide-y divide-stone-200">
        {items.map(course => (
          <li key={course.id} className="py-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-medium">{course.course_name}</p>
                <p className="text-xs text-stone-500">
                  {course.institutions?.institution_name || 'Unknown institution'} · {course.qualification_type}
                  {mode === 'recheck'
                    ? ` · ${course.recheck_reasons.join(', ')}`
                    : ` · ${course.verification_status?.replace('_', ' ')}`}
                </p>
              </div>
              <button
                className="btn-secondary inline-flex items-center gap-1.5 text-xs"
                onClick={() => setOpenId(openId === course.id ? null : course.id)}
                aria-expanded={openId === course.id}
              >
                {openId === course.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Review
              </button>
            </div>
            {openId === course.id && <CourseReview course={course} mode={mode} onDone={loadQueue} />}
          </li>
        ))}
      </ul>
    )
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>

  return (
    <div className="space-y-6">
      <header className="border-b border-stone-300 pb-5">
        <h1 className="page-title">Verification queue</h1>
        <p className="page-sub">New and imported courses stay unpublished until an admin checks them against the official page. Only active, verified courses reach the Course Matcher.</p>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map(item => (
          <button
            key={item.key}
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => { setTab(item.key); setOpenId(null) }}
            className={`px-3 py-1.5 text-xs rounded-full border ${tab === item.key ? 'bg-ink text-white border-ink' : 'bg-white text-stone-600 border-stone-300'}`}
          >
            {item.label} ({item.key === 'pending' ? institutions.length + courses.length : recheck.length})
          </button>
        ))}
      </div>

      {tab === 'pending' ? (
        <>
          <section className="card">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><Building2 size={18} /> Institutions ({institutions.length})</h2>
            {institutions.length === 0 ? (
              <p className="text-sm text-stone-500">No institutions are awaiting verification.</p>
            ) : (
              <ul className="divide-y divide-stone-200">
                {institutions.map(institution => (
                  <li key={institution.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div>
                      <p className="font-medium">{institution.institution_name}</p>
                      <p className="text-xs text-stone-500">{institution.institution_type} · {institution.province || 'Province not set'} · {institution.verification_status?.replace('_', ' ')}</p>
                      {institution.official_website ? (
                        <a className="mt-1 inline-flex items-center gap-1 text-xs underline" href={institution.official_website} target="_blank" rel="noreferrer">
                          Official website <ExternalLink size={12} />
                        </a>
                      ) : (
                        <p className="mt-1 text-xs text-amber-700">No confirmed website yet. <Link className="underline" to={`/admin/institutions/${institution.id}/edit`}>Add it</Link> before verifying.</p>
                      )}
                    </div>
                    <button
                      className="btn-primary inline-flex items-center gap-2"
                      disabled={processingId === institution.id || !institution.official_website}
                      onClick={() => approveInstitution(institution.id)}
                    >
                      <ShieldCheck size={16} /> {processingId === institution.id ? 'Saving…' : 'Verify'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><BookOpen size={18} /> Courses ({courses.length})</h2>
            {courseList(courses, 'pending')}
          </section>
        </>
      ) : (
        <section className="card">
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><RefreshCw size={18} /> Needs re-check ({recheck.length})</h2>
          <p className="mb-4 text-xs text-stone-500">Published courses last checked more than 12 months ago, never checked, or whose intakes have all closed. They stay published while you review them.</p>
          {courseList(recheck, 'recheck')}
        </section>
      )}
    </div>
  )
}
