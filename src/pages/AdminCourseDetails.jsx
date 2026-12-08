import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarDays, ExternalLink, FileCheck2, Pencil, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import {
  getCourseById,
  getCourseIntakes,
  getCourseLinks,
  getCourseRequirements,
} from '../lib/adminApi'

export default function AdminCourseDetails() {
  const { id } = useParams()
  const [course, setCourse] = useState(null)
  const [requirements, setRequirements] = useState([])
  const [links, setLinks] = useState([])
  const [intakes, setIntakes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [courseData, requirementData, linkData, intakeData] = await Promise.all([
          getCourseById(id),
          getCourseRequirements(id),
          getCourseLinks(id),
          getCourseIntakes(id),
        ])
        if (!courseData) throw new Error('Course not found.')
        if (!active) return
        setCourse(courseData)
        setRequirements(requirementData)
        setLinks(linkData)
        setIntakes(intakeData)
      } catch (loadError) {
        if (active) setError(loadError.message || 'Could not load course details.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [id])

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>
  if (error) return <div className="card"><p className="mb-4 text-red-700">{error}</p><Link className="btn-secondary inline-flex" to="/admin/courses">Back to courses</Link></div>

  const courseId = encodeURIComponent(id)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-300 pb-5">
        <div>
          <Link className="mb-3 inline-flex text-sm underline" to="/admin/courses">Back to courses</Link>
          <h1 className="page-title">{course.course_name}</h1>
          <p className="page-sub">{course.institutions?.institution_name || 'Unknown institution'} · {course.qualification_type}</p>
        </div>
        <Link className="btn-primary inline-flex items-center gap-2" to={`/admin/courses/${id}/edit`}><Pencil size={16} /> Edit course</Link>
      </header>

      <section className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div><p className="label">Verification</p><p className="flex items-center gap-2 text-sm"><ShieldCheck size={15} />{course.verification_status?.replace('_', ' ')}</p></div>
        <div><p className="label">Campus</p><p className="text-sm">{course.campuses?.campus_name || 'Not specified'}</p></div>
        <div><p className="label">Admission Point Score</p><p className="text-sm">{course.minimum_aps ?? 'Not specified'}</p></div>
        <div><p className="label">Duration</p><p className="text-sm">{course.duration_years ? `${course.duration_years} years` : 'Not specified'}</p></div>
        <div><p className="label">Study mode</p><p className="text-sm">{course.study_mode || 'Not specified'}</p></div>
        <div><p className="label">Province</p><p className="text-sm">{course.province || 'Not specified'}</p></div>
        {course.description && <div className="sm:col-span-2 lg:col-span-3"><p className="label">Description</p><p className="whitespace-pre-wrap text-sm">{course.description}</p></div>}
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <article className="card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Admission requirements</h2>
            <Link className="text-xs underline" to={`/admin/requirements?courseId=${courseId}`}>Manage</Link>
          </div>
          {requirements.length ? <ul className="space-y-2 text-sm">{requirements.map(item => <li key={item.id} className="border-b border-stone-200 pb-2">{item.subject_name}{item.minimum_percentage != null ? ` — ${item.minimum_percentage}%` : ''}{item.is_compulsory ? ' (required)' : ' (optional)'}</li>)}</ul> : <p className="text-sm text-stone-500">No subject requirements recorded.</p>}
        </article>
        <article className="card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Official links</h2>
            <Link className="text-xs underline" to={`/admin/links?courseId=${courseId}`}>Manage</Link>
          </div>
          {links.length ? <ul className="space-y-2 text-sm">{links.map(item => <li key={item.id}><a className="inline-flex items-center gap-1 underline" href={item.url} target="_blank" rel="noreferrer">{item.title || item.link_type} <ExternalLink size={12} /></a></li>)}</ul> : <p className="text-sm text-stone-500">No official links recorded.</p>}
        </article>
        <article className="card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Intakes</h2>
            <Link className="text-xs underline" to={`/admin/intakes?courseId=${courseId}`}>Manage</Link>
          </div>
          {intakes.length ? <ul className="space-y-2 text-sm">{intakes.map(item => <li key={item.id} className="flex items-start gap-2 border-b border-stone-200 pb-2"><CalendarDays size={14} className="mt-0.5 shrink-0" /><span>{item.academic_year} · {item.application_status}{item.closing_date ? ` · closes ${item.closing_date}` : ''}</span></li>)}</ul> : <p className="text-sm text-stone-500">No intake periods recorded.</p>}
        </article>
      </section>
      <Link to={`/admin/verification`} className="inline-flex items-center gap-2 text-sm underline"><FileCheck2 size={15} /> Open verification queue</Link>
    </div>
  )
}
