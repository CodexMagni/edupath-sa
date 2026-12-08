import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Building2, MapPin, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  createCampus,
  createCourse,
  createCourseIntake,
  createCourseLink,
  createCourseRequirement,
  createInstitution,
  deleteCourseRequirement,
  getCourseById,
  getCourseRequirements,
  getInstitutionById,
  getCampusesByInstitution,
  getInstitutions,
  updateCourse,
  updateInstitution,
} from '../lib/adminApi'
import Spinner from '../components/Spinner'

const PROVINCES = [
  'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo',
  'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape',
]

const INSTITUTION_TYPES = [
  'Public University', 'Private University', 'Public TVET College',
  'Private College', 'Private Higher Education Institution', 'Other recognised education provider',
]

const QUALIFICATIONS = [
  'Certificate', 'Diploma', 'Degree (Bachelor)', 'Honours Degree',
  "Master's Degree", 'Doctoral Degree', 'Short Course', 'Micro-credential',
]

const CATEGORIES = [
  'Humanities', 'Social Sciences', 'Business & Commerce', 'Engineering & Technology',
  'Computer Science & IT', 'Health Sciences', 'Natural Sciences', 'Education',
  'Law & Legal Studies', 'Creative Arts', 'Agriculture & Environmental Studies',
  'Tourism & Hospitality', 'Vocational & Technical',
]

function httpUrl(value, label) {
  if (!value) return null
  const parsed = new URL(value)
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`${label} must use an http or https URL.`)
  }
  return parsed.href
}

function Field({ label, children, required = false }) {
  return (
    <label className="block">
      <span className="label">{label}{required && ' *'}</span>
      {children}
    </label>
  )
}

function TextField({ label, required, ...props }) {
  return (
    <Field label={label} required={required}>
      <input className="input" required={required} {...props} />
    </Field>
  )
}

function SelectField({ label, options, required, ...props }) {
  return (
    <Field label={label} required={required}>
      <select className="input" required={required} {...props}>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map(option => {
          const value = typeof option === 'string' ? option : option.value
          const text = typeof option === 'string' ? option : option.label
          return <option key={value} value={value}>{text}</option>
        })}
      </select>
    </Field>
  )
}

function PageHeader({ title, description, backTo }) {
  return (
    <div className="mb-6">
      <Link to={backTo} className="mb-5 inline-flex items-center gap-2 text-sm text-stone-600 hover:text-accent">
        <ArrowLeft size={16} /> Back
      </Link>
      <h1 className="page-title">{title}</h1>
      <p className="page-sub">{description}</p>
    </div>
  )
}

function AdminInstitutionForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const editing = Boolean(id)
  const [institution, setInstitution] = useState(null)
  const [loading, setLoading] = useState(editing)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!editing) return undefined
    let active = true
    getInstitutionById(id)
      .then(data => {
        if (!data) throw new Error('Institution not found.')
        if (active) setInstitution(data)
      })
      .catch(error => {
        if (active) setLoadError(error.message || 'Could not load institution.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [editing, id])

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const data = Object.fromEntries(form.entries())

    setSaving(true)
    try {
      const institutionData = {
        institution_name: data.institution_name.trim(),
        institution_type: data.institution_type,
        official_website: httpUrl(data.official_website, 'Official website'),
        general_application_url: httpUrl(data.general_application_url, 'Application portal'),
        province: data.province || null,
        city: data.city || null,
        physical_address: data.physical_address || null,
        contact_email: data.contact_email || null,
        contact_number: data.contact_number || null,
      }
      if (editing) {
        await updateInstitution(id, institutionData)
      } else {
        await createInstitution({
          ...institutionData,
          verification_status: 'unverified',
          is_active: true,
        })
      }
      toast.success(editing ? 'Institution updated.' : 'Institution added. Add its campuses and courses next.')
      navigate('/admin/institutions')
    } catch (error) {
      toast.error(error.message || 'Could not add institution')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>
  if (loadError) return <div className="card"><p className="mb-4 text-red-700">{loadError}</p><Link className="btn-secondary inline-flex" to="/admin/institutions">Back to institutions</Link></div>

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={editing ? 'Edit institution' : 'Add institution'} description={editing ? 'Update institution contact and official information.' : 'Create an institution record before adding campuses and courses.'} backTo="/admin/institutions" />
      <form className="card grid gap-5 md:grid-cols-2" onSubmit={submit}>
        <TextField name="institution_name" label="Institution name" required maxLength={200} defaultValue={institution?.institution_name || ''} />
        <SelectField name="institution_type" label="Institution type" options={INSTITUTION_TYPES} required defaultValue={institution?.institution_type || ''} />
        <TextField name="official_website" label="Official website" type="url" placeholder="https://" defaultValue={institution?.official_website || ''} />
        <TextField name="general_application_url" label="Application portal" type="url" placeholder="https://" defaultValue={institution?.general_application_url || ''} />
        <SelectField name="province" label="Province" options={PROVINCES} defaultValue={institution?.province || ''} />
        <TextField name="city" label="City" maxLength={100} defaultValue={institution?.city || ''} />
        <TextField name="contact_email" label="Contact email" type="email" defaultValue={institution?.contact_email || ''} />
        <TextField name="contact_number" label="Contact number" type="tel" defaultValue={institution?.contact_number || ''} />
        <div className="md:col-span-2">
          <Field label="Physical address">
            <textarea name="physical_address" rows="3" maxLength={500} className="input" defaultValue={institution?.physical_address || ''} />
          </Field>
        </div>
        <div className="md:col-span-2 flex justify-end">
          <button className="btn-primary" type="submit" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Add institution'}
          </button>
        </div>
      </form>
    </div>
  )
}

function AdminCampuses() {
  const [institutions, setInstitutions] = useState([])
  const [campuses, setCampuses] = useState([])
  const [institutionId, setInstitutionId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getInstitutions({ page: 1, limit: 100 })
      .then(result => setInstitutions(result.data))
      .catch(error => toast.error(error.message || 'Could not load institutions'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!institutionId) {
      setCampuses([])
      return
    }
    getCampusesByInstitution(institutionId)
      .then(setCampuses)
      .catch(error => toast.error(error.message || 'Could not load campuses'))
  }, [institutionId])

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const data = Object.fromEntries(form.entries())
    setSaving(true)
    try {
      await createCampus({
        institution_id: data.institution_id,
        campus_name: data.campus_name.trim(),
        province: data.province || null,
        city: data.city || null,
        address: data.address || null,
        is_active: true,
      })
      toast.success('Campus added')
      event.currentTarget.reset()
      setInstitutionId('')
    } catch (error) {
      toast.error(error.message || 'Could not add campus')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Campuses" description="Manage campus locations for each institution." backTo="/admin/institutions" />
      <form className="card grid gap-5 md:grid-cols-2" onSubmit={submit}>
        <SelectField
          name="institution_id"
          label="Institution"
          options={institutions.map(item => ({ value: item.id, label: item.institution_name }))}
          required
          value={institutionId}
          onChange={event => setInstitutionId(event.target.value)}
        />
        <TextField name="campus_name" label="Campus name" required maxLength={200} />
        <SelectField name="province" label="Province" options={PROVINCES} />
        <TextField name="city" label="City" maxLength={100} />
        <div className="md:col-span-2">
          <Field label="Address"><textarea name="address" rows="2" maxLength={500} className="input" /></Field>
        </div>
        <div className="md:col-span-2 flex justify-end">
          <button className="btn-primary" type="submit" disabled={saving || !institutions.length}>
            {saving ? 'Saving…' : 'Add campus'}
          </button>
        </div>
      </form>
      {institutionId && (
        <section className="card">
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><MapPin size={18} /> Existing campuses</h2>
          {campuses.length
            ? <ul className="divide-y divide-stone-300">{campuses.map(campus => <li className="py-3" key={campus.id}>{campus.campus_name}<span className="ml-2 text-sm text-stone-600">{campus.city}{campus.province ? `, ${campus.province}` : ''}</span></li>)}</ul>
            : <p className="text-sm text-stone-600">No campuses are listed for this institution yet.</p>}
        </section>
      )}
    </div>
  )
}

// Requirement lines: "Subject: 60", "Subject: pass", "Mathematics or Mathematical Literacy: 50",
// with an optional "(optional)" marker for non-compulsory subjects.
// Mathematics and Mathematical Literacy are different subjects: Maths Literacy only
// satisfies a Mathematics requirement when it is written as an "or" alternative.
function parseRequirementLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const optional = /\(optional\)/i.test(line)
      const clean = line.replace(/\(optional\)/ig, '').trim()
      const match = clean.match(/^(.+?)\s*:\s*(\d{1,3}\s*%?|pass)$/i)
      const minimum = match && !/^pass$/i.test(match[2]) ? Number(match[2].replace('%', '')) : null
      if (!match || (minimum !== null && minimum > 100)) {
        throw new Error(`Use “Subject: percentage” for admission requirements. Invalid line: ${line}`)
      }
      const [subject, ...alternatives] = match[1].split(/\s+or\s+/i).map(part => part.trim()).filter(Boolean)
      return {
        subject_name: subject,
        minimum_percentage: minimum,
        is_compulsory: !optional,
        accepted_alternatives: alternatives.length ? alternatives.join(', ') : null,
      }
    })
}

function requirementsToText(requirements) {
  return (requirements || []).map(requirement => {
    const names = [requirement.subject_name, ...String(requirement.accepted_alternatives || '')
      .split(/\s*[,;/]\s*/).filter(Boolean)].join(' or ')
    const minimum = requirement.minimum_percentage === null ? 'pass' : requirement.minimum_percentage
    return `${names}: ${minimum}${requirement.is_compulsory === false ? ' (optional)' : ''}`
  }).join('\n')
}

function splitList(value, separator) {
  return [...new Set(String(value || '').split(separator).map(item => item.trim()).filter(Boolean))]
}

function AdminCourseForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const editing = Boolean(id)
  const [institutions, setInstitutions] = useState([])
  const [campuses, setCampuses] = useState([])
  const [institutionId, setInstitutionId] = useState('')
  const [campusId, setCampusId] = useState('')
  const [course, setCourse] = useState(null)
  const [requirementsText, setRequirementsText] = useState('')
  const [existingRequirements, setExistingRequirements] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    async function loadForm() {
      try {
        const [institutionResult, courseResult, requirementRows] = await Promise.all([
          getInstitutions({ page: 1, limit: 500 }),
          editing ? getCourseById(id) : Promise.resolve(null),
          editing ? getCourseRequirements(id) : Promise.resolve([]),
        ])
        if (!active) return
        if (editing && !courseResult) throw new Error('Course not found.')
        setInstitutions(institutionResult.data)
        if (courseResult) {
          setCourse(courseResult)
          setInstitutionId(courseResult.institution_id)
          setCampusId(courseResult.campus_id || '')
          setExistingRequirements(requirementRows)
          setRequirementsText(requirementsToText(requirementRows))
        }
      } catch (error) {
        if (active) setLoadError(error.message || 'Could not load course form.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadForm()
    return () => { active = false }
  }, [editing, id])

  useEffect(() => {
    if (!institutionId) {
      setCampuses([])
      return
    }
    let active = true
    getCampusesByInstitution(institutionId)
      .then(data => { if (active) setCampuses(data) })
      .catch(error => { if (active) toast.error(error.message || 'Could not load campuses') })
    return () => { active = false }
  }, [institutionId])

  async function submit(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const data = Object.fromEntries(new FormData(formElement).entries())
    setSaving(true)
    let course
    try {
      const courseData = {
        institution_id: data.institution_id,
        campus_id: data.campus_id || null,
        course_name: data.course_name.trim(),
        qualification_type: data.qualification_type,
        faculty: data.faculty || null,
        course_category: data.course_category || null,
        description: data.description || null,
        duration_years: data.duration_years ? Number(data.duration_years) : null,
        study_mode: data.study_mode || null,
        minimum_aps: data.minimum_aps ? Number(data.minimum_aps) : null,
        province: data.province || null,
        field_tags: splitList(String(data.field_tags || '').toLowerCase(), /[,;\n]/).slice(0, 12),
        summary_plain: data.summary_plain?.trim() || null,
        career_outcomes: splitList(data.career_outcomes, /\r?\n/).slice(0, 12),
        last_verified_at: data.last_verified_at ? new Date(`${data.last_verified_at}T12:00:00Z`).toISOString() : null,
      }
      const requirements = parseRequirementLines(requirementsText)
      if (!requirements.length && !data.minimum_aps) {
        throw new Error('Add at least one admission requirement or a minimum APS.')
      }

      if (editing) {
        await updateCourse(id, courseData)
        if (requirementsText.trim() !== requirementsToText(existingRequirements).trim()) {
          // Replace the requirement set so the matcher sees exactly what the form shows.
          await Promise.all(existingRequirements.map(requirement => deleteCourseRequirement(requirement.id)))
          await Promise.all(requirements.map(requirement => createCourseRequirement({ course_id: id, ...requirement })))
        }
        toast.success('Course updated.')
        navigate(`/admin/courses/${id}`)
        return
      }

      const courseUrl = httpUrl(data.course_url, 'Course information URL')
      const applicationUrl = httpUrl(data.application_url, 'Application portal URL')
      if (data.opening_date && data.closing_date && data.closing_date < data.opening_date) {
        throw new Error('The application closing date must be on or after the opening date.')
      }

      course = await createCourse({
        ...courseData,
        verification_status: 'unverified',
        is_active: false,
      })

      const ancillaryWrites = [
        ...requirements.map(requirement => createCourseRequirement({
          course_id: course.id,
          ...requirement,
          source_url: courseUrl,
        })),
        ...(courseUrl ? [createCourseLink({
          course_id: course.id,
          link_type: 'COURSE_INFORMATION',
          title: 'Official course information',
          url: courseUrl,
        })] : []),
        ...(applicationUrl ? [createCourseLink({
          course_id: course.id,
          link_type: 'APPLICATION',
          title: 'Official application portal',
          url: applicationUrl,
        })] : []),
        ...(data.academic_year ? [createCourseIntake({
          course_id: course.id,
          academic_year: Number(data.academic_year),
          opening_date: data.opening_date || null,
          closing_date: data.closing_date || null,
          application_status: data.application_status || 'pending',
        })] : []),
      ]

      const results = await Promise.allSettled(ancillaryWrites)
      const failedWrites = results.filter(result => result.status === 'rejected')
      if (failedWrites.length) {
        console.error('Course saved with incomplete catalogue details:', failedWrites)
        throw new Error(`The course record was created, but ${failedWrites.length} admission/link/intake detail(s) could not be saved. Course ID: ${course.id}.`)
      }

      toast.success('Course created as a draft. Verify and publish it from the course catalogue.')
      navigate('/admin/courses')
    } catch (error) {
      toast.error(error.message || 'Could not add course')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>
  if (loadError) return <div className="card"><p className="mb-4 text-red-700">{loadError}</p><Link className="btn-secondary inline-flex" to="/admin/courses">Back to courses</Link></div>

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={editing ? 'Edit course' : 'Add course'} description={editing ? 'Update course details, admission requirements and matching fields. Manage links and intakes from their dedicated pages.' : 'Create a draft with its admission requirements, official links, and intake details.'} backTo={editing ? `/admin/courses/${id}` : '/admin/courses'} />
      {!institutions.length ? (
        <div className="card">
          <p className="mb-4">Add an institution before creating a course.</p>
          <Link className="btn-primary inline-flex" to="/admin/institutions/add">Add institution</Link>
        </div>
      ) : (
        <form className="card grid gap-5 md:grid-cols-2" onSubmit={submit}>
          <SelectField
            name="institution_id"
            label="Institution"
            options={institutions.map(item => ({ value: item.id, label: item.institution_name }))}
            required
            value={institutionId}
            onChange={event => { setInstitutionId(event.target.value); setCampusId('') }}
          />
          <Field label="Campus">
            <select className="input" name="campus_id" disabled={!institutionId} value={campusId} onChange={event => setCampusId(event.target.value)}>
              <option value="">All / not specified</option>
              {campuses.map(campus => <option value={campus.id} key={campus.id}>{campus.campus_name}</option>)}
            </select>
          </Field>
          <TextField name="course_name" label="Course name" required maxLength={200} defaultValue={course?.course_name || ''} />
          <SelectField name="qualification_type" label="Qualification" options={QUALIFICATIONS} required defaultValue={course?.qualification_type || ''} />
          <SelectField name="course_category" label="Study field" options={CATEGORIES} defaultValue={course?.course_category || ''} />
          <SelectField name="province" label="Province" options={PROVINCES} defaultValue={course?.province || ''} />
          <TextField name="faculty" label="Faculty" maxLength={150} defaultValue={course?.faculty || ''} />
          <TextField name="duration_years" label="Duration (years)" type="number" min="1" max="10" defaultValue={course?.duration_years || ''} />
          <SelectField name="study_mode" label="Study mode" options={['Full-time', 'Part-time', 'Distance', 'Blended']} defaultValue={course?.study_mode || ''} />
          <TextField name="minimum_aps" label="Minimum APS (institution's own scale)" type="number" min="0" max="60" defaultValue={course?.minimum_aps ?? ''} />
          <div className="md:col-span-2">
            <Field label="Description"><textarea name="description" rows="3" maxLength={2000} className="input" defaultValue={course?.description || ''} /></Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Admission subject requirements">
              <textarea
                rows="5"
                className="input font-mono text-sm"
                placeholder={'Mathematics: 60\nPhysical Sciences: 60\nEnglish: 50\nLife Sciences: 50 (optional)'}
                value={requirementsText}
                onChange={event => setRequirementsText(event.target.value)}
              />
              <span className="mt-1 block text-xs text-stone-600">
                One per line: “Subject: minimum %” (or “Subject: pass”). Add “(optional)” for subjects that are not compulsory.
                Mathematics and Mathematical Literacy are different subjects: Maths Literacy only counts if you write
                “Mathematics or Mathematical Literacy: 50”. “English” matches English Home Language and First Additional Language.
              </span>
            </Field>
          </div>
          <div className="md:col-span-2 border-t border-stone-300 pt-5">
            <h2 className="font-semibold">Matching and learner summary</h2>
            <p className="text-xs text-stone-600">Used by the Course Matcher. Learners read this text directly, with no AI call.</p>
          </div>
          <TextField name="field_tags" label="Field-of-study tags" maxLength={300} placeholder="engineering, electrical, computers" defaultValue={(course?.field_tags || []).join(', ')} />
          <TextField name="last_verified_at" label="Official page last checked" type="date" max={new Date().toISOString().slice(0, 10)} defaultValue={course?.last_verified_at ? course.last_verified_at.slice(0, 10) : ''} />
          <div className="md:col-span-2">
            <Field label="Plain-language summary"><textarea name="summary_plain" rows="3" maxLength={600} className="input" placeholder="What you study, in two or three short sentences a Grade 11 learner understands." defaultValue={course?.summary_plain || ''} /></Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Career outcomes (one per line)"><textarea name="career_outcomes" rows="3" maxLength={800} className="input" placeholder={'Electrical engineer\nPower systems technician'} defaultValue={(course?.career_outcomes || []).join('\n')} /></Field>
          </div>
          {!editing && <>
            <TextField name="course_url" label="Official course information URL" type="url" placeholder="https://" required />
            <TextField name="application_url" label="Official application portal URL" type="url" placeholder="https://" required />
            <TextField name="academic_year" label="Intake year" type="number" min={new Date().getFullYear()} max="2040" defaultValue={new Date().getFullYear() + 1} required />
            <SelectField name="application_status" label="Application status" options={['open', 'closing_soon', 'closed', 'pending']} />
            <TextField name="opening_date" label="Application opening date" type="date" />
            <TextField name="closing_date" label="Application closing date" type="date" />
          </>}
          <div className="md:col-span-2 flex items-center justify-between border-t border-stone-300 pt-5">
            <span className="flex items-center gap-2 text-sm text-stone-600"><BookOpen size={16} /> {editing ? 'Existing verification and publication status are preserved.' : 'New courses remain unpublished until verified.'}</span>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving course…' : editing ? 'Save changes' : 'Save course draft'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export { AdminCampuses, AdminCourseForm, AdminInstitutionForm }
