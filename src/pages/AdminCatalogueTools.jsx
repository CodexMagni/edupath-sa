import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import {
  createCourseIntake,
  createCourseLink,
  createCourseRequirement,
  deleteCourseIntake,
  deleteCourseLink,
  deleteCourseRequirement,
  getCourseIntakes,
  getCourseLinks,
  getCourseRequirements,
  getCourses,
  updateCourseIntake,
  updateCourseLink,
  updateCourseRequirement,
} from '../lib/adminApi'

const MODES = {
  requirements: {
    title: 'Course requirements',
    description: 'Manage admission subject requirements for a course.',
    empty: 'No admission requirements have been added.',
    fields: [
      { name: 'subject_name', label: 'Subject', required: true },
      { name: 'minimum_percentage', label: 'Minimum percentage', type: 'number', min: 0, max: 100 },
      { name: 'accepted_alternatives', label: 'Accepted alternatives' },
      { name: 'requirement_description', label: 'Notes' },
      { name: 'source_url', label: 'Official source URL', type: 'url' },
    ],
  },
  links: {
    title: 'Course links',
    description: 'Manage the official information and application links for a course.',
    empty: 'No active links have been added.',
    fields: [
      { name: 'link_type', label: 'Link type', type: 'select', required: true, options: ['COURSE_INFORMATION', 'APPLICATION', 'PROSPECTUS', 'ADMISSION_REQUIREMENTS', 'FUNDING', 'CAMPUS_INFORMATION', 'OTHER'] },
      { name: 'title', label: 'Link title', required: true },
      { name: 'url', label: 'URL', type: 'url', required: true },
    ],
  },
  intakes: {
    title: 'Course intakes',
    description: 'Manage application periods and deadlines for a course.',
    empty: 'No intake periods have been added.',
    fields: [
      { name: 'academic_year', label: 'Academic year', type: 'number', min: 2024, max: 2040, required: true },
      { name: 'opening_date', label: 'Opening date', type: 'date' },
      { name: 'closing_date', label: 'Closing date', type: 'date' },
      { name: 'application_status', label: 'Application status', type: 'select', required: true, options: ['open', 'closing_soon', 'closed', 'pending'] },
      { name: 'notes', label: 'Notes' },
    ],
  },
}

const API = {
  requirements: {
    list: getCourseRequirements,
    create: createCourseRequirement,
    update: updateCourseRequirement,
    remove: deleteCourseRequirement,
  },
  links: {
    list: getCourseLinks,
    create: createCourseLink,
    update: updateCourseLink,
    remove: deleteCourseLink,
  },
  intakes: {
    list: getCourseIntakes,
    create: createCourseIntake,
    update: updateCourseIntake,
    remove: deleteCourseIntake,
  },
}

function emptyValues(mode) {
  if (mode === 'requirements') return { subject_name: '', minimum_percentage: '', accepted_alternatives: '', requirement_description: '', source_url: '', is_compulsory: true }
  if (mode === 'links') return { link_type: 'COURSE_INFORMATION', title: '', url: '' }
  return { academic_year: String(new Date().getFullYear() + 1), opening_date: '', closing_date: '', application_status: 'pending', notes: '' }
}

function cleanValues(mode, values, courseId) {
  const result = { ...values }
  if (mode === 'requirements') {
    result.course_id = courseId
    result.minimum_percentage = result.minimum_percentage === '' ? null : Number(result.minimum_percentage)
  } else if (mode === 'links') {
    result.course_id = courseId
  } else {
    result.course_id = courseId
    result.academic_year = Number(result.academic_year)
    result.opening_date = result.opening_date || null
    result.closing_date = result.closing_date || null
  }
  return result
}

export default function AdminCatalogueTools({ mode }) {
  const config = MODES[mode]
  const api = API[mode]
  const [searchParams] = useSearchParams()
  const [courses, setCourses] = useState([])
  const [courseId, setCourseId] = useState(searchParams.get('courseId') || '')
  const [records, setRecords] = useState([])
  const [values, setValues] = useState(() => emptyValues(mode))
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getCourses({ page: 1, limit: 500 })
      .then(result => {
        if (active) setCourses(result.data)
      })
      .catch(error => {
        if (active) toast.error(error.message || 'Could not load courses')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    if (!courseId) {
      setRecords([])
      return () => { active = false }
    }

    api.list(courseId)
      .then(data => {
        if (active) setRecords(data)
      })
      .catch(error => {
        if (active) toast.error(error.message || `Could not load ${config.title.toLowerCase()}`)
      })
    return () => { active = false }
  }, [api, config, courseId])

  const selectedCourse = useMemo(
    () => courses.find(course => course.id === courseId),
    [courses, courseId],
  )

  function resetForm() {
    setValues(emptyValues(mode))
    setEditingId(null)
  }

  async function submit(event) {
    event.preventDefault()
    if (mode === 'intakes' && values.opening_date && values.closing_date && values.closing_date < values.opening_date) {
      toast.error('The closing date must be on or after the opening date.')
      return
    }

    setSaving(true)
    try {
      const payload = cleanValues(mode, values, courseId)
      if (editingId) {
        await api.update(editingId, payload)
        toast.success('Record updated.')
      } else {
        await api.create(payload)
        toast.success('Record added.')
      }
      setRecords(await api.list(courseId))
      resetForm()
    } catch (error) {
      toast.error(error.message || 'Could not save this record.')
    } finally {
      setSaving(false)
    }
  }

  function editRecord(record) {
    const formValues = { ...emptyValues(mode), ...record }
    for (const field of config.fields) {
      if (field.type === 'number') formValues[field.name] = record[field.name] == null ? '' : String(record[field.name])
      if (field.type === 'date') formValues[field.name] = record[field.name] || ''
    }
    setValues(formValues)
    setEditingId(record.id)
  }

  async function removeRecord(id) {
    if (!window.confirm('Delete this record? This cannot be undone.')) return
    try {
      await api.remove(id)
      setRecords(await api.list(courseId))
      if (editingId === id) resetForm()
      toast.success('Record deleted.')
    } catch (error) {
      toast.error(error.message || 'Could not delete this record.')
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-stone-300 pb-5">
        <h1 className="page-title">{config.title}</h1>
        <p className="page-sub">{config.description}</p>
      </header>

      <label className="block max-w-2xl">
        <span className="label">Course</span>
        <select className="input" value={courseId} onChange={event => { setCourseId(event.target.value); resetForm() }}>
          <option value="">Select a course</option>
          {courses.map(course => (
            <option key={course.id} value={course.id}>
              {course.course_name} — {course.institutions?.institution_name || 'Unknown institution'}
            </option>
          ))}
        </select>
      </label>

      {!courses.length && (
        <div className="card text-sm text-stone-600">No courses are available to manage.</div>
      )}

      {selectedCourse && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
          <section className="card">
            <h2 className="mb-4 font-semibold">{editingId ? 'Edit record' : 'Add record'}</h2>
            <form className="space-y-4" onSubmit={submit}>
              {config.fields.map(field => (
                <label key={field.name} className="block">
                  <span className="label">{field.label}{field.required ? ' *' : ''}</span>
                  {field.type === 'select' ? (
                    <select className="input" required={field.required} value={values[field.name] ?? ''} onChange={event => setValues(current => ({ ...current, [field.name]: event.target.value }))}>
                      {field.options.map(option => <option value={option} key={option}>{option.replaceAll('_', ' ')}</option>)}
                    </select>
                  ) : (
                    <input
                      className="input"
                      type={field.type || 'text'}
                      min={field.min}
                      max={field.max}
                      required={field.required}
                      value={values[field.name] ?? ''}
                      onChange={event => setValues(current => ({ ...current, [field.name]: event.target.value }))}
                    />
                  )}
                </label>
              ))}
              {mode === 'requirements' && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={Boolean(values.is_compulsory)} onChange={event => setValues(current => ({ ...current, is_compulsory: event.target.checked }))} />
                  Compulsory subject
                </label>
              )}
              <div className="flex flex-wrap gap-3">
                <button className="btn-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Update record' : 'Add record'}</button>
                {editingId && <button className="btn-secondary" type="button" onClick={resetForm}>Cancel edit</button>}
              </div>
            </form>
          </section>

          <section className="card">
            <h2 className="mb-4 font-semibold">{selectedCourse.course_name}</h2>
            {!records.length ? (
              <p className="text-sm text-stone-500">{config.empty}</p>
            ) : (
              <ul className="divide-y divide-stone-200">
                {records.map(record => (
                  <li key={record.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium">
                        {record.subject_name || record.title || `${record.academic_year} intake`}
                      </p>
                      <p className="break-all text-xs text-stone-500">
                        {record.minimum_percentage != null ? `Minimum ${record.minimum_percentage}%` : record.url || record.application_status || record.notes || ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button className="text-xs underline" type="button" onClick={() => editRecord(record)}>Edit</button>
                      <button className="text-xs text-red-700 underline" type="button" onClick={() => removeRecord(record.id)}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
