import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  BookOpen, Globe, MapPin, Award, Users, GraduationCap, CheckCircle,
  AlertCircle, Clock, ChevronRight, Save, Bookmark, ShieldCheck,
  Calendar, FileText, Link as LinkIcon, FileDown
} from 'lucide-react'
import { getCourseById, getCourseRequirements, getCourseLinks, getCourseIntakes } from '../lib/courseCatalogApi'
import { saveCourse, unsaveCourse, isCourseSaved, recordApplicationIntent } from '../lib/courseCatalogApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

export default function CourseDetails() {
  const { id } = useParams()
  const { tr } = useI18n()
  const navigate = useNavigate()
  
  const [course, setCourse] = useState(null)
  const [requirements, setRequirements] = useState([])
  const [links, setLinks] = useState([])
  const [intakes, setIntakes] = useState([])
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savingCourse, setSavingCourse] = useState(null)
  const [showIntakes, setShowIntakes] = useState(false)

  useEffect(() => {
    if (id) {
      loadData()
    }
  }, [id])

  async function loadData() {
    setLoading(true)
    try {
      const [courseData, reqData, linksData, intakesData] = await Promise.all([
        getCourseById(id),
        getCourseRequirements(id),
        getCourseLinks(id),
        getCourseIntakes(id)
      ])
      
      setCourse(courseData)
      setRequirements(reqData)
      setLinks(linksData)
      setIntakes(intakesData)
      
      // Check if saved
      const isSaved = await isCourseSaved(id)
      setSaved(isSaved)
    } catch (error) {
      toast.error('Failed to load course: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function toggleSave(e) {
    e.stopPropagation()
    setSavingCourse(id)
    
    try {
      if (saved) {
        await unsaveCourse(id)
        setSaved(false)
        toast.success('Course removed from saved')
      } else {
        await saveCourse(id)
        setSaved(true)
        toast.success('Course saved')
      }
    } catch (error) {
      toast.error(error.message || 'Failed to update saved status')
    } finally {
      setSavingCourse(null)
    }
  }

  async function handleApplyNow(e) {
    e.stopPropagation()
    
    // Check if application URL exists
    if (!course?.application_url) {
      toast.error('Application link not available')
      return
    }

    // Check application status
    const hasOpenIntake = intakes.some(i => i.application_status === 'open')
    
    if (!hasOpenIntake) {
      toast.error('Application period is currently closed')
      return
    }

    // Record intent
    try {
      await recordApplicationIntent(id)
    } catch (error) {
      // Continue anyway if intent recording fails
    }

    // Redirect to application URL
    window.open(course.application_url, '_blank')
    toast.success('Redirecting to application portal...')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!course) {
    return (
      <div className="text-center py-16">
        <BookOpen size={48} className="mx-auto mb-4 text-stone-400" />
        <h3 className="text-lg font-semibold text-stone-700">Course not found</h3>
        <Link to="/courses" className="text-ink hover:underline mt-4 inline-block">
          Back to courses
        </Link>
      </div>
    )
  }

  const hasApplicationUrl = course.application_url || course.course_links?.some(l => l.link_type === 'APPLICATION')
  const openIntakes = intakes.filter(i => i.application_status === 'open')

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="border-b border-stone-300 pb-6">
        <Link to="/courses" className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-ink mb-4">
          <ChevronRight size={16} className="rotate-180" /> Back to courses
        </Link>
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 bg-gradient-to-br from-ink to-stone-800 rounded-xl flex items-center justify-center flex-shrink-0">
            <GraduationCap size={48} className="text-white" />
          </div>
          <div className="flex-1">
            <h1 className="page-title">{course.course_name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-lg font-medium text-stone-900">
                {course.institutions?.institution_name}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">
                {course.verification_status === 'verified' && <CheckCircle size={14} className="mr-1" />}
                {course.verification_status.replace('_', ' ')}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-sm font-medium bg-purple-100 text-purple-800">
                {course.qualification_type}
              </span>
              {course.study_mode && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-sm font-medium bg-blue-100 text-blue-800">
                  {course.study_mode}
                </span>
              )}
              {course.minimum_aps && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-sm font-medium bg-emerald-100 text-emerald-800">
                  <Award size={14} className="mr-1" /> {course.minimum_aps} APS
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left Column - Course Info */}
        <div className="space-y-6">
          {/* Overview */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <BookOpen size={16} /> Course Overview
              </h3>
            </div>
            <div className="p-5 space-y-4">
              {course.faculty && (
                <div>
                  <p className="text-xs text-stone-500 uppercase tracking-widest mb-1">Faculty</p>
                  <p className="font-medium">{course.faculty}</p>
                </div>
              )}
              {course.department && (
                <div>
                  <p className="text-xs text-stone-500 uppercase tracking-widest mb-1">Department</p>
                  <p className="font-medium">{course.department}</p>
                </div>
              )}
              {course.duration_years && (
                <div>
                  <p className="text-xs text-stone-500 uppercase tracking-widest mb-1">Duration</p>
                  <p className="font-medium">{course.duration_years} year{course.duration_years !== 1 ? 's' : ''}</p>
                </div>
              )}
              {course.study_mode && (
                <div>
                  <p className="text-xs text-stone-500 uppercase tracking-widest mb-1">Study Mode</p>
                  <p className="font-medium">{course.study_mode}</p>
                </div>
              )}
              {course.minimum_aps !== null && (
                <div>
                  <p className="text-xs text-stone-500 uppercase tracking-widest mb-1">Minimum APS</p>
                  <p className="font-medium text-emerald-700">{course.minimum_aps}</p>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {course.description && (
            <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="p-5 border-b border-stone-200 bg-stone-50">
                <h3 className="font-semibold text-sm uppercase tracking-widest">Description</h3>
              </div>
              <div className="p-5 text-sm text-stone-600 leading-relaxed">
                {course.description}
              </div>
            </div>
          )}

          {/* Application Links */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <LinkIcon size={16} /> Application Links
              </h3>
            </div>
            <div className="p-5 space-y-3">
              {course.application_url ? (
                <button
                  onClick={handleApplyNow}
                  className="w-full btn-primary flex items-center justify-center gap-2 py-3"
                >
                  <FileText size={18} /> Apply Now
                </button>
              ) : (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-sm font-semibold text-amber-900 mb-1">Application Link Not Available</p>
                      <p className="text-xs text-amber-800">
                        This course does not have a direct application URL in our database. Please check the institution's official website for application information.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {links.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-stone-900">Additional Links</h4>
                  {links.map(link => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-ink hover:underline"
                    >
                      <LinkIcon size={14} />
                      {link.title || link.link_type}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Save Button */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5">
              <button
                onClick={toggleSave}
                disabled={savingCourse === id}
                className={`w-full py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                  saved
                    ? 'bg-ink text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {saved ? (
                  <>
                    <CheckCircle size={18} /> Saved
                  </>
                ) : (
                  <>
                    <Bookmark size={18} /> Save Course
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column - Requirements & Intakes */}
        <div className="space-y-6">
          {/* Admission Requirements */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <ShieldCheck size={16} /> Admission Requirements
              </h3>
            </div>
            <div className="p-5">
              {requirements.length > 0 ? (
                <div className="space-y-3">
                  {requirements.map(req => (
                    <div key={req.id} className="bg-stone-50 rounded-lg p-3">
                      <div className="flex items-start gap-2">
                        {req.is_compulsory ? (
                          <CheckCircle className="text-emerald-600 flex-shrink-0 mt-0.5" size={16} />
                        ) : (
                          <AlertCircle className="text-stone-400 flex-shrink-0 mt-0.5" size={16} />
                        )}
                        <div>
                          <p className="font-medium text-sm">{req.subject_name}</p>
                          {req.minimum_percentage && (
                            <p className="text-xs text-stone-600">Minimum: {req.minimum_percentage}%</p>
                          )}
                          {req.accepted_alternatives && (
                            <p className="text-xs text-stone-500 mt-1">
                              Accepts: {req.accepted_alternatives}
                            </p>
                          )}
                        </div>
                      </div>
                      {req.requirement_description && (
                        <p className="text-xs text-stone-500 mt-2">{req.requirement_description}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <ShieldCheck size={24} className="text-stone-400" />
                  </div>
                  <p className="text-sm text-stone-500">
                    No specific subject requirements listed for this course
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Intake Periods */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center justify-between">
                <Calendar size={16} /> Intake Periods
                <button
                  onClick={() => setShowIntakes(!showIntakes)}
                  className="text-xs text-ink hover:underline"
                >
                  {showIntakes ? 'Show less' : 'Show all'}
                </button>
              </h3>
            </div>
            <div className="p-5">
              <div className="space-y-2">
                {(showIntakes ? intakes : intakes.slice(0, 2)).map(intake => (
                  <div key={intake.id} className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-medium text-stone-900">{intake.academic_year}</span>
                      {intake.closing_date && (
                        <span className="ml-2 text-xs text-stone-500">
                          Closes {new Date(intake.closing_date).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })}
                        </span>
                      )}
                    </div>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                      ${intake.application_status === 'open' ? 'bg-emerald-100 text-emerald-700' :
                        intake.application_status === 'closing_soon' ? 'bg-amber-100 text-amber-700' :
                        intake.application_status === 'closed' ? 'bg-stone-200 text-stone-600' :
                        'bg-blue-100 text-blue-700'}`}>
                      {intake.application_status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
              {intakes.length > 2 && !showIntakes && (
                <button
                  onClick={() => setShowIntakes(true)}
                  className="mt-3 w-full btn-secondary text-xs py-2"
                >
                  View all {intakes.length} intakes
                </button>
              )}
            </div>
          </div>

          {/* Career Opportunities */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <Users size={16} /> Career Opportunities
              </h3>
            </div>
            <div className="p-5">
              <p className="text-sm text-stone-600 mb-4">
                Graduates of this course can pursue careers in:
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">
                  Industry related to qualification
                </span>
                <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">
                  Professional certification
                </span>
                <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">
                  Further study
                </span>
              </div>
            </div>
          </div>

          {/* Institution Info */}
          {course.institutions && (
            <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="p-5 border-b border-stone-200 bg-stone-50">
                <h3 className="font-semibold text-sm uppercase tracking-widest">Institution Information</h3>
              </div>
              <div className="p-5 space-y-3">
                {course.institutions.province && (
                  <div className="flex items-center text-sm text-stone-600">
                    <MapPin size={16} className="mr-2 text-stone-400 flex-shrink-0" />
                    {course.institutions.province}
                  </div>
                )}
                {course.institutions.city && (
                  <div className="flex items-center text-sm text-stone-600">
                    <MapPin size={16} className="mr-2 text-stone-400 flex-shrink-0" />
                    {course.institutions.city}
                  </div>
                )}
                {course.institutions.official_website && (
                  <div>
                    <a href={course.institutions.official_website} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-ink hover:underline">
                      {course.institutions.official_website}
                    </a>
                  </div>
                )}
                {course.institutions.general_application_url && (
                  <div>
                    <a href={course.institutions.general_application_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-ink hover:underline">
                      General Application Portal
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Verification Info */}
          {course.last_verified_at && (
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-5">
              <div className="flex items-start gap-3">
                <Clock className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                <div>
                  <p className="text-xs font-semibold text-amber-800 uppercase tracking-widest mb-1">Last Verified</p>
                  <p className="text-sm text-amber-900">
                    {new Date(course.last_verified_at).toLocaleDateString('en-ZA', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                  <p className="text-xs text-amber-700 mt-2">
                    Information verified by our team. Always confirm with the official institution website.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
